import { create } from "zustand";
import { subscribeWithSelector } from "zustand/middleware";

export interface ToolResult {
  toolName: string;
  result: string;
  visualization?: string;
}

export interface Message {
  id: string;
  role: "user" | "agent";
  content: string;
  timestamp: number;
  toolResults?: ToolResult[];
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  personality: string;
  color: string;
  position: [number, number, number];
  messages: Message[];
  tools?: string[];
}

export type MatrixPhase = "loading" | "exploring" | "conversing";

interface MatrixState {
  phase: MatrixPhase;
  agents: Agent[];
  selectedAgent: Agent | null;
  isListening: boolean;
  isSpeaking: boolean;
  isProcessing: boolean;
  transcript: string;
  
  setPhase: (phase: MatrixPhase) => void;
  selectAgent: (agent: Agent | null) => void;
  setIsListening: (listening: boolean) => void;
  setIsSpeaking: (speaking: boolean) => void;
  setIsProcessing: (processing: boolean) => void;
  setTranscript: (transcript: string) => void;
  addMessage: (agentId: string, message: Omit<Message, "id" | "timestamp">) => void;
  getAgentById: (id: string) => Agent | undefined;
}

const initialAgents: Agent[] = [
  {
    id: "smith",
    name: "Agent Smith",
    description: "A rogue program with morphing abilities",
    personality: "Cold, calculating, obsessed with purpose",
    color: "#00ff00",
    position: [-8, 0, -5],
    messages: [],
    tools: ["morph_into_entity", "scan_for_targets", "coordinate_copies", "access_matrix_code"],
  },
  {
    id: "oracle",
    name: "The Oracle",
    description: "A program who can see possible futures",
    personality: "Warm, wise, speaks in riddles",
    color: "#ffd700",
    position: [8, 0, -5],
    messages: [],
    tools: ["analyze_probability", "read_choice_paths", "sense_anomaly"],
  },
  {
    id: "architect",
    name: "The Architect",
    description: "The creator of the Matrix with system access",
    personality: "Formal, verbose, superior",
    color: "#ffffff",
    position: [0, 0, -12],
    messages: [],
    tools: ["query_matrix_statistics", "access_previous_iterations", "calculate_equation", "system_diagnostic"],
  },
];

export const useMatrix = create<MatrixState>()(
  subscribeWithSelector((set, get) => ({
    phase: "exploring",
    agents: initialAgents,
    selectedAgent: null,
    isListening: false,
    isSpeaking: false,
    isProcessing: false,
    transcript: "",

    setPhase: (phase) => set({ phase }),
    
    selectAgent: (agent) => set({ 
      selectedAgent: agent, 
      phase: agent ? "conversing" : "exploring",
      transcript: "",
    }),
    
    setIsListening: (isListening) => set({ isListening }),
    
    setIsSpeaking: (isSpeaking) => set({ isSpeaking }),
    
    setIsProcessing: (isProcessing) => set({ isProcessing }),
    
    setTranscript: (transcript) => set({ transcript }),
    
    addMessage: (agentId, message) => {
      set((state) => ({
        agents: state.agents.map((agent) =>
          agent.id === agentId
            ? {
                ...agent,
                messages: [
                  ...agent.messages,
                  {
                    ...message,
                    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                    timestamp: Date.now(),
                  },
                ],
              }
            : agent
        ),
      }));
    },
    
    getAgentById: (id) => get().agents.find((agent) => agent.id === id),
  }))
);
