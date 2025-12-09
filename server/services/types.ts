export interface ServiceConfig {
  enabled: boolean;
  endpoint?: string;
  apiKey?: string;
  options?: Record<string, unknown>;
}

export interface ServiceHealth {
  status: "healthy" | "degraded" | "offline";
  lastCheck: Date;
  message?: string;
  capabilities: string[];
}

export interface InputSignal {
  type: "voice" | "text" | "neural" | "gesture" | "gaze";
  timestamp: number;
  source: string;
  data: unknown;
  confidence?: number;
}

export interface OutputSignal {
  type: "audio" | "visual" | "haptic" | "neural";
  timestamp: number;
  target: string;
  data: unknown;
  priority?: number;
}

export interface AgentContext {
  agentId: string;
  sessionId: string;
  userId?: string;
  conversationHistory: Array<{
    role: "user" | "assistant" | "system" | "tool";
    content: string;
    timestamp: number;
  }>;
  neuralState?: NeuralState;
  xrState?: XRState;
}

export interface NeuralState {
  connected: boolean;
  signalQuality: number;
  focusLevel: number;
  emotionalValence: number;
  intentSignals: IntentSignal[];
}

export interface IntentSignal {
  type: string;
  confidence: number;
  timestamp: number;
  decoded?: string;
}

export interface XRState {
  deviceType: "desktop" | "mobile" | "vr_headset" | "ar_glasses";
  spatialPosition: { x: number; y: number; z: number };
  spatialRotation: { x: number; y: number; z: number; w: number };
  handTracking?: boolean;
  eyeTracking?: boolean;
  controllers?: ControllerState[];
}

export interface ControllerState {
  hand: "left" | "right";
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  buttons: Record<string, boolean>;
  axes: Record<string, number>;
}

export interface Capabilities {
  voice: {
    input: boolean;
    output: boolean;
    cloning: boolean;
    languages: string[];
  };
  neural: {
    available: boolean;
    inputTypes: string[];
    outputTypes: string[];
    bandwidth: number;
  };
  xr: {
    available: boolean;
    deviceType: string;
    features: string[];
  };
  llm: {
    available: boolean;
    models: string[];
    toolCalling: boolean;
    streaming: boolean;
  };
}
