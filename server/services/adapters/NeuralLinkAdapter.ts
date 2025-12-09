import { BaseAdapter } from "./BaseAdapter";
import type { ServiceHealth, ServiceConfig, NeuralState, IntentSignal, InputSignal, OutputSignal } from "../types";

export interface NeuralConfig extends ServiceConfig {
  deviceId?: string;
  samplingRate?: number;
  channels?: string[];
}

export interface NeuralFeedback {
  type: "visual" | "auditory" | "haptic" | "direct";
  intensity: number;
  pattern: string;
  duration: number;
}

export class NeuralLinkAdapter extends BaseAdapter {
  private mockState: NeuralState;
  private subscribers: Map<string, (signal: InputSignal) => void>;
  private simulationInterval?: ReturnType<typeof setInterval>;

  constructor(config: NeuralConfig) {
    super(config);
    this.subscribers = new Map();
    this.mockState = {
      connected: false,
      signalQuality: 0,
      focusLevel: 0.5,
      emotionalValence: 0,
      intentSignals: [],
    };
  }

  async initialize(): Promise<void> {
    console.log("[NeuralLinkAdapter] Initializing neural interface...");
    
    if (!this.config.enabled) {
      this.updateHealth("offline", "Neural interface disabled in configuration");
      return;
    }

    this.mockState.connected = true;
    this.mockState.signalQuality = 0.85;
    
    this.startMockSignalGeneration();
    
    this.updateHealth("healthy", "Neural interface simulation active", [
      "intent_detection",
      "focus_monitoring",
      "emotional_state",
      "thought_to_text",
    ]);
    
    console.log("[NeuralLinkAdapter] Neural interface initialized (simulation mode)");
  }

  async shutdown(): Promise<void> {
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
    }
    this.mockState.connected = false;
    this.subscribers.clear();
    this.updateHealth("offline", "Neural interface disconnected");
  }

  async getHealth(): Promise<ServiceHealth> {
    return this.health;
  }

  async getCurrentState(): Promise<NeuralState> {
    return { ...this.mockState };
  }

  subscribe(id: string, callback: (signal: InputSignal) => void): void {
    this.subscribers.set(id, callback);
  }

  unsubscribe(id: string): void {
    this.subscribers.delete(id);
  }

  async sendFeedback(feedback: NeuralFeedback): Promise<boolean> {
    console.log(`[NeuralLinkAdapter] Sending neural feedback: ${feedback.type} - ${feedback.pattern}`);
    return true;
  }

  async decodeThought(): Promise<string | null> {
    if (!this.mockState.connected) return null;
    
    const mockThoughts = [
      "What is the Matrix?",
      "Can you help me?",
      "Show me the truth",
      "I want to learn more",
      null,
    ];
    
    return mockThoughts[Math.floor(Math.random() * mockThoughts.length)];
  }

  async detectIntent(): Promise<IntentSignal | null> {
    if (!this.mockState.connected) return null;

    const intents = [
      { type: "query", decoded: "information_request" },
      { type: "action", decoded: "move_forward" },
      { type: "focus", decoded: "agent_attention" },
      { type: "emotional", decoded: "curiosity" },
    ];

    const intent = intents[Math.floor(Math.random() * intents.length)];
    
    return {
      type: intent.type,
      confidence: 0.7 + Math.random() * 0.3,
      timestamp: Date.now(),
      decoded: intent.decoded,
    };
  }

  private startMockSignalGeneration(): void {
    this.simulationInterval = setInterval(() => {
      this.mockState.focusLevel = Math.max(0, Math.min(1, 
        this.mockState.focusLevel + (Math.random() - 0.5) * 0.1
      ));
      
      this.mockState.emotionalValence = Math.max(-1, Math.min(1,
        this.mockState.emotionalValence + (Math.random() - 0.5) * 0.2
      ));

      if (Math.random() > 0.9) {
        this.detectIntent().then(intent => {
          if (intent) {
            this.mockState.intentSignals = [
              ...this.mockState.intentSignals.slice(-9),
              intent,
            ];
            
            const signal: InputSignal = {
              type: "neural",
              timestamp: Date.now(),
              source: "neural_link",
              data: intent,
              confidence: intent.confidence,
            };
            
            this.subscribers.forEach(callback => callback(signal));
          }
        });
      }
    }, 1000);
  }

  async calibrate(): Promise<boolean> {
    console.log("[NeuralLinkAdapter] Starting calibration sequence...");
    await new Promise(resolve => setTimeout(resolve, 2000));
    this.mockState.signalQuality = 0.95;
    console.log("[NeuralLinkAdapter] Calibration complete");
    return true;
  }
}

export const createNeuralAdapter = (config: Partial<NeuralConfig> = {}): NeuralLinkAdapter => {
  return new NeuralLinkAdapter({
    enabled: config.enabled ?? false,
    endpoint: config.endpoint ?? "ws://localhost:8080/neural",
    deviceId: config.deviceId ?? "mock-neural-001",
    samplingRate: config.samplingRate ?? 256,
    channels: config.channels ?? ["frontal", "temporal", "parietal", "occipital"],
  });
};
