import { BaseAdapter } from "./BaseAdapter";
import type { ServiceHealth, ServiceConfig } from "../types";

export interface VoiceConfig extends ServiceConfig {
  ttsProvider?: "chatterbox" | "openai" | "elevenlabs";
  sttProvider?: "web_speech" | "whisper" | "deepgram";
  defaultVoice?: string;
  cloneVoicesPath?: string;
}

export interface VoiceSynthesisRequest {
  text: string;
  voice: string;
  speed?: number;
  pitch?: number;
  emotion?: string;
  cloneFromSample?: boolean;
}

export interface VoiceSynthesisResponse {
  audioBuffer: Buffer;
  format: "mp3" | "wav" | "opus";
  duration: number;
  voiceCloned: boolean;
}

export interface SpeechRecognitionResult {
  transcript: string;
  confidence: number;
  isFinal: boolean;
  alternatives?: Array<{ transcript: string; confidence: number }>;
}

export class VoiceAdapter extends BaseAdapter {
  private ttsServiceUrl: string;
  private voiceProfiles: Map<string, { samplePath: string; params: Record<string, number> }>;

  constructor(config: VoiceConfig) {
    super(config);
    this.ttsServiceUrl = process.env.TTS_SERVICE_URL || "http://localhost:5001";
    this.voiceProfiles = new Map([
      ["smith", { samplePath: "voices/smith.wav", params: { exaggeration: 0.6, cfg_weight: 0.4 } }],
      ["oracle", { samplePath: "voices/oracle.wav", params: { exaggeration: 0.5, cfg_weight: 0.5 } }],
      ["architect", { samplePath: "voices/architect.wav", params: { exaggeration: 0.3, cfg_weight: 0.6 } }],
    ]);
  }

  async initialize(): Promise<void> {
    console.log("[VoiceAdapter] Initializing voice interface...");
    
    if (!this.config.enabled) {
      this.updateHealth("offline", "Voice interface disabled in configuration");
      return;
    }

    const capabilities = ["tts_openai", "stt_web_speech"];
    
    try {
      const response = await fetch(`${this.ttsServiceUrl}/health`);
      if (response.ok) {
        const data = await response.json();
        if (data.chatterbox_available) {
          capabilities.push("voice_cloning");
        }
      }
    } catch {
      console.log("[VoiceAdapter] Chatterbox TTS service not available, using fallback");
    }

    this.updateHealth("healthy", "Voice interface ready", capabilities);
    console.log("[VoiceAdapter] Voice interface initialized");
  }

  async shutdown(): Promise<void> {
    this.updateHealth("offline", "Voice interface shutdown");
  }

  async getHealth(): Promise<ServiceHealth> {
    return this.health;
  }

  async synthesize(request: VoiceSynthesisRequest): Promise<VoiceSynthesisResponse | null> {
    const profile = this.voiceProfiles.get(request.voice);
    
    if (request.cloneFromSample && profile) {
      try {
        const response = await fetch(`${this.ttsServiceUrl}/synthesize`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: request.text,
            agent_id: request.voice,
            ...profile.params,
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.voice_cloned && data.audio_base64) {
            return {
              audioBuffer: Buffer.from(data.audio_base64, "base64"),
              format: data.format || "wav",
              duration: 0,
              voiceCloned: true,
            };
          }
        }
      } catch (error) {
        console.log("[VoiceAdapter] Voice cloning failed, using fallback:", error);
      }
    }

    return this.synthesizeWithOpenAI(request);
  }

  private async synthesizeWithOpenAI(request: VoiceSynthesisRequest): Promise<VoiceSynthesisResponse | null> {
    const OpenAI = (await import("openai")).default;
    const openai = new OpenAI();

    const voiceMap: Record<string, "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer"> = {
      smith: "onyx",
      oracle: "nova",
      architect: "echo",
    };

    try {
      const response = await openai.audio.speech.create({
        model: "tts-1",
        voice: voiceMap[request.voice] || "alloy",
        input: request.text,
        speed: request.speed || 1.0,
      });

      const audioBuffer = Buffer.from(await response.arrayBuffer());
      
      return {
        audioBuffer,
        format: "mp3",
        duration: 0,
        voiceCloned: false,
      };
    } catch (error) {
      console.error("[VoiceAdapter] OpenAI TTS failed:", error);
      return null;
    }
  }

  async addVoiceProfile(
    name: string,
    samplePath: string,
    params: Record<string, number>
  ): Promise<void> {
    this.voiceProfiles.set(name, { samplePath, params });
    console.log(`[VoiceAdapter] Added voice profile: ${name}`);
  }

  getAvailableVoices(): string[] {
    return Array.from(this.voiceProfiles.keys());
  }

  hasVoiceCloning(): boolean {
    return this.health.capabilities.includes("voice_cloning");
  }
}

export const createVoiceAdapter = (config: Partial<VoiceConfig> = {}): VoiceAdapter => {
  return new VoiceAdapter({
    enabled: config.enabled ?? true,
    ttsProvider: config.ttsProvider ?? "openai",
    sttProvider: config.sttProvider ?? "web_speech",
    defaultVoice: config.defaultVoice ?? "alloy",
    cloneVoicesPath: config.cloneVoicesPath ?? "attached_assets/voices",
  });
};
