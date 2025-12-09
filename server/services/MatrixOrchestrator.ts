import { NeuralLinkAdapter, createNeuralAdapter } from "./adapters/NeuralLinkAdapter";
import { XRAdapter, createXRAdapter } from "./adapters/XRAdapter";
import { VoiceAdapter, createVoiceAdapter } from "./adapters/VoiceAdapter";
import { LLMAdapter, createLLMAdapter } from "./adapters/LLMAdapter";
import type { Capabilities, AgentContext, InputSignal, NeuralState, XRState } from "./types";

export interface OrchestratorConfig {
  enableNeural: boolean;
  enableXR: boolean;
  enableVoice: boolean;
  enableLLM: boolean;
}

export interface SessionContext {
  sessionId: string;
  userId: string;
  agentContext: AgentContext;
  neuralState?: NeuralState;
  xrState?: XRState;
  xrSessionId?: string;
}

export class MatrixOrchestrator {
  private neuralAdapter: NeuralLinkAdapter;
  private xrAdapter: XRAdapter;
  private voiceAdapter: VoiceAdapter;
  private llmAdapter: LLMAdapter;
  private sessions: Map<string, SessionContext>;
  private inputHandlers: Map<string, (signal: InputSignal) => void>;
  private initialized: boolean = false;

  constructor(config: OrchestratorConfig) {
    this.neuralAdapter = createNeuralAdapter({ enabled: config.enableNeural });
    this.xrAdapter = createXRAdapter({ enabled: config.enableXR });
    this.voiceAdapter = createVoiceAdapter({ enabled: config.enableVoice });
    this.llmAdapter = createLLMAdapter({ enabled: config.enableLLM });
    this.sessions = new Map();
    this.inputHandlers = new Map();
  }

  async initialize(): Promise<void> {
    console.log("[MatrixOrchestrator] Initializing all adapters...");
    
    await Promise.all([
      this.neuralAdapter.initialize(),
      this.xrAdapter.initialize(),
      this.voiceAdapter.initialize(),
      this.llmAdapter.initialize(),
    ]);

    this.neuralAdapter.subscribe("orchestrator", (signal) => {
      this.handleNeuralInput(signal);
    });

    this.initialized = true;
    console.log("[MatrixOrchestrator] All adapters initialized");
  }

  async shutdown(): Promise<void> {
    console.log("[MatrixOrchestrator] Shutting down all adapters...");
    
    await Promise.all([
      this.neuralAdapter.shutdown(),
      this.xrAdapter.shutdown(),
      this.voiceAdapter.shutdown(),
      this.llmAdapter.shutdown(),
    ]);

    this.sessions.clear();
    this.inputHandlers.clear();
    this.initialized = false;
    
    console.log("[MatrixOrchestrator] All adapters shutdown");
  }

  async getCapabilities(): Promise<Capabilities> {
    const [neuralHealth, xrHealth, voiceHealth, llmHealth] = await Promise.all([
      this.neuralAdapter.getHealth(),
      this.xrAdapter.getHealth(),
      this.voiceAdapter.getHealth(),
      this.llmAdapter.getHealth(),
    ]);

    return {
      voice: {
        input: voiceHealth.capabilities.includes("stt_web_speech") || voiceHealth.capabilities.includes("stt_whisper"),
        output: voiceHealth.status === "healthy",
        cloning: voiceHealth.capabilities.includes("voice_cloning"),
        languages: ["en"],
      },
      neural: {
        available: neuralHealth.status === "healthy",
        inputTypes: neuralHealth.capabilities.filter(c => c.includes("detection") || c.includes("monitoring")),
        outputTypes: neuralHealth.capabilities.filter(c => c.includes("feedback")),
        bandwidth: neuralHealth.status === "healthy" ? 256 : 0,
      },
      xr: {
        available: xrHealth.status === "healthy",
        deviceType: "desktop",
        features: xrHealth.capabilities,
      },
      llm: {
        available: llmHealth.status === "healthy",
        models: [this.llmAdapter.getModel()],
        toolCalling: llmHealth.capabilities.includes("tool_calling"),
        streaming: llmHealth.capabilities.includes("streaming"),
      },
    };
  }

  async getSystemHealth(): Promise<Record<string, { status: string; capabilities: string[] }>> {
    const [neuralHealth, xrHealth, voiceHealth, llmHealth] = await Promise.all([
      this.neuralAdapter.getHealth(),
      this.xrAdapter.getHealth(),
      this.voiceAdapter.getHealth(),
      this.llmAdapter.getHealth(),
    ]);

    return {
      neural: { status: neuralHealth.status, capabilities: neuralHealth.capabilities },
      xr: { status: xrHealth.status, capabilities: xrHealth.capabilities },
      voice: { status: voiceHealth.status, capabilities: voiceHealth.capabilities },
      llm: { status: llmHealth.status, capabilities: llmHealth.capabilities },
    };
  }

  async createSession(userId: string, deviceType: XRState["deviceType"] = "desktop"): Promise<SessionContext> {
    const sessionId = `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const xrSession = await this.xrAdapter.createSession(userId, deviceType);
    const neuralState = await this.neuralAdapter.getCurrentState();
    const xrState = await this.xrAdapter.getSessionState(xrSession.id);

    const session: SessionContext = {
      sessionId,
      userId,
      agentContext: {
        agentId: "",
        sessionId,
        userId,
        conversationHistory: [],
        neuralState,
        xrState: xrState || undefined,
      },
      neuralState,
      xrState: xrState || undefined,
      xrSessionId: xrSession.id,
    };

    this.sessions.set(sessionId, session);
    console.log(`[MatrixOrchestrator] Created session: ${sessionId}`);
    
    return session;
  }

  async endSession(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId);
    if (session?.xrSessionId) {
      await this.xrAdapter.endSession(session.xrSessionId);
    }
    this.sessions.delete(sessionId);
    console.log(`[MatrixOrchestrator] Ended session: ${sessionId}`);
  }

  async processUserInput(
    sessionId: string,
    agentId: string,
    input: string,
    inputType: "text" | "voice" | "neural" = "text"
  ): Promise<{
    response: string;
    audioBuffer?: Buffer;
    voiceCloned?: boolean;
    toolResults?: Array<{ toolName: string; result: string; visualization?: string }>;
  }> {
    const session = this.sessions.get(sessionId);
    
    const context: AgentContext = session?.agentContext || {
      agentId,
      sessionId,
      conversationHistory: [],
    };

    context.agentId = agentId;
    
    context.conversationHistory.push({
      role: "user",
      content: input,
      timestamp: Date.now(),
    });

    const { getToolsForAgent, executeTool } = await import("../agentTools");
    const { generateAgentResponse } = await import("../openai");
    
    const result = await generateAgentResponse(
      agentId,
      input,
      context.conversationHistory.map(msg => ({
        role: msg.role as "user" | "agent",
        content: msg.content,
      }))
    );
    
    return {
      response: result.response,
      audioBuffer: result.audioBuffer,
      voiceCloned: result.voiceCloned,
      toolResults: result.toolResults?.map(tr => ({
        toolName: tr.toolName,
        result: tr.result,
        visualization: tr.visualization,
      })),
    };

  }

  private handleNeuralInput(signal: InputSignal): void {
    console.log("[MatrixOrchestrator] Received neural input:", signal);
    
    this.inputHandlers.forEach(handler => handler(signal));
  }

  onInput(id: string, handler: (signal: InputSignal) => void): void {
    this.inputHandlers.set(id, handler);
  }

  offInput(id: string): void {
    this.inputHandlers.delete(id);
  }

  getNeuralAdapter(): NeuralLinkAdapter {
    return this.neuralAdapter;
  }

  getXRAdapter(): XRAdapter {
    return this.xrAdapter;
  }

  getVoiceAdapter(): VoiceAdapter {
    return this.voiceAdapter;
  }

  getLLMAdapter(): LLMAdapter {
    return this.llmAdapter;
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}

let orchestratorInstance: MatrixOrchestrator | null = null;

export function getOrchestrator(): MatrixOrchestrator {
  if (!orchestratorInstance) {
    orchestratorInstance = new MatrixOrchestrator({
      enableNeural: false,
      enableXR: true,
      enableVoice: true,
      enableLLM: true,
    });
  }
  return orchestratorInstance;
}

export async function initializeOrchestrator(): Promise<MatrixOrchestrator> {
  const orchestrator = getOrchestrator();
  if (!orchestrator.isInitialized()) {
    await orchestrator.initialize();
  }
  return orchestrator;
}
