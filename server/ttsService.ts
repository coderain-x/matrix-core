import OpenAI from "openai";

interface TTSResponse {
  audioBuffer?: Buffer;
  voiceCloned: boolean;
  message?: string;
}

interface ChatterboxResponse {
  audio_base64: string;
  format: string;
  voice_cloned: boolean;
  message?: string;
}

interface AgentVoiceConfig {
  chatterboxParams: {
    exaggeration: number;
    cfg_weight: number;
  };
  openaiVoice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
}

const agentVoiceConfigs: Record<string, AgentVoiceConfig> = {
  smith: {
    chatterboxParams: { exaggeration: 0.6, cfg_weight: 0.4 },
    openaiVoice: "onyx",
  },
  oracle: {
    chatterboxParams: { exaggeration: 0.5, cfg_weight: 0.5 },
    openaiVoice: "nova",
  },
  architect: {
    chatterboxParams: { exaggeration: 0.3, cfg_weight: 0.6 },
    openaiVoice: "echo",
  },
};

const TTS_SERVICE_URL = process.env.TTS_SERVICE_URL || "http://localhost:5001";

async function tryChatterboxTTS(
  text: string,
  agentId: string
): Promise<TTSResponse | null> {
  try {
    const config = agentVoiceConfigs[agentId];
    if (!config) return null;

    const response = await fetch(`${TTS_SERVICE_URL}/synthesize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        agent_id: agentId,
        exaggeration: config.chatterboxParams.exaggeration,
        cfg_weight: config.chatterboxParams.cfg_weight,
      }),
    });

    if (!response.ok) {
      console.log("Chatterbox TTS service returned error:", response.status);
      return null;
    }

    const data: ChatterboxResponse = await response.json();

    if (data.voice_cloned && data.audio_base64) {
      const audioBuffer = Buffer.from(data.audio_base64, "base64");
      return {
        audioBuffer,
        voiceCloned: true,
        message: data.message,
      };
    }

    console.log("Chatterbox response:", data.message);
    return null;
  } catch (error) {
    console.log("Chatterbox TTS service not available:", error);
    return null;
  }
}

async function openaiTTS(
  text: string,
  agentId: string,
  openai: OpenAI
): Promise<Buffer | undefined> {
  const config = agentVoiceConfigs[agentId];
  if (!config) return undefined;

  try {
    const audioResponse = await openai.audio.speech.create({
      model: "tts-1",
      voice: config.openaiVoice,
      input: text,
      response_format: "mp3",
    });

    const arrayBuffer = await audioResponse.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error("OpenAI TTS error:", error);
    return undefined;
  }
}

export async function generateSpeech(
  text: string,
  agentId: string,
  openai: OpenAI
): Promise<{ audioBuffer?: Buffer; voiceCloned: boolean; format: string }> {
  const chatterboxResult = await tryChatterboxTTS(text, agentId);
  
  if (chatterboxResult?.audioBuffer) {
    console.log(`Using Chatterbox voice clone for ${agentId}`);
    return {
      audioBuffer: chatterboxResult.audioBuffer,
      voiceCloned: true,
      format: "wav",
    };
  }

  console.log(`Falling back to OpenAI TTS for ${agentId}`);
  const openaiBuffer = await openaiTTS(text, agentId, openai);
  
  return {
    audioBuffer: openaiBuffer,
    voiceCloned: false,
    format: "mp3",
  };
}

export async function checkTTSServiceHealth(): Promise<{
  chatterboxAvailable: boolean;
  voiceSamples: Record<string, boolean>;
}> {
  try {
    const response = await fetch(`${TTS_SERVICE_URL}/health`);
    if (response.ok) {
      const data = await response.json();
      return {
        chatterboxAvailable: data.chatterbox_available,
        voiceSamples: data.voice_samples,
      };
    }
  } catch {
    console.log("TTS service not reachable");
  }
  return {
    chatterboxAvailable: false,
    voiceSamples: { smith: false, oracle: false, architect: false },
  };
}
