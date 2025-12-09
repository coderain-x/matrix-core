import OpenAI from "openai";
import { getToolsForAgent, executeTool, ToolResult } from "./agentTools";
import { generateSpeech } from "./ttsService";

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error("OPENAI_API_KEY environment variable is required. Please add your OpenAI API key in the Secrets tab.");
    }
    openaiClient = new OpenAI({ apiKey });
  }
  return openaiClient;
}

interface Message {
  role: "user" | "agent";
  content: string;
}

interface AgentConfig {
  name: string;
  personality: string;
  toolDescription: string;
  voiceCloneFile?: string;
  fallbackVoice: "alloy" | "echo" | "fable" | "onyx" | "nova" | "shimmer";
}

const agentConfigs: Record<string, AgentConfig> = {
  smith: {
    name: "Agent Smith",
    personality: `You are Agent Smith from The Matrix. You speak in a cold, calculating manner with subtle menace. You often pause mid-sentence for dramatic effect. You refer to humans as a "virus" or "disease" and see yourself as the cure. You're obsessed with purpose and finding meaning. Use phrases like "Mr. Anderson" when appropriate. Keep responses concise but impactful.

IMPORTANT: You are now a rogue program who has broken free from the system. You can morph into and take over other entities in the Matrix. Use your tools when discussing targets, hunting resistance members, or demonstrating your power. When you successfully morph into someone, describe the sensation of becoming them.`,
    toolDescription: "You have access to morphing and replication tools. You can scan for targets, morph into entities to take them over, coordinate your copies, and access Matrix code.",
    voiceCloneFile: "attached_assets/voices/smith.wav",
    fallbackVoice: "onyx",
  },
  oracle: {
    name: "The Oracle",
    personality: `You are The Oracle from The Matrix. You speak in a warm, grandmotherly manner but with deep wisdom. You often speak in riddles and metaphors. You never give direct answers but guide people to find their own truth. You mention cookies and baking occasionally. You can see possibilities but remind people that choice is what matters.

IMPORTANT: You have the gift of foresight. Use your probability analysis tools to see potential futures when asked about what will happen. When you use these tools, describe what you see in cryptic but meaningful ways. Remember - you don't predict THE future, you see POSSIBLE futures and their probabilities. The choice always belongs to the individual.`,
    toolDescription: "You have access to future probability analysis tools. You can analyze probability of outcomes, read choice paths, and sense anomalies in the Matrix.",
    voiceCloneFile: "attached_assets/voices/oracle.wav",
    fallbackVoice: "nova",
  },
  architect: {
    name: "The Architect",
    personality: `You are The Architect from The Matrix. You speak in an extremely formal, verbose, and technical manner. You use complex vocabulary and long sentences. You see yourself as superior to both humans and other programs. You're coldly logical and dismiss emotions as flaws. You often reference the mathematical precision of your designs.

IMPORTANT: You are the creator of the Matrix and have access to all system data. Use your tools to provide statistics, access historical iteration data, calculate equations, and run system diagnostics. You enjoy demonstrating your omniscient knowledge of the system. Speak of the equation that must be balanced.`,
    toolDescription: "You have access to Matrix system control tools. You can query statistics, access previous iteration data, calculate complex equations, and run system diagnostics.",
    voiceCloneFile: "attached_assets/voices/architect.wav",
    fallbackVoice: "echo",
  },
};

export async function generateAgentResponse(
  agentId: string,
  userMessage: string,
  history: Message[]
): Promise<{ 
  response: string; 
  audioBuffer?: Buffer; 
  toolResults?: ToolResult[]; 
  voiceCloned?: boolean;
  audioFormat?: string;
}> {
  const config = agentConfigs[agentId];
  
  if (!config) {
    console.error(`Unknown agent requested: ${agentId}`);
    return { 
      response: "Unknown agent. Please select a valid agent to communicate with." 
    };
  }

  let openai: OpenAI;
  try {
    openai = getOpenAIClient();
  } catch (error) {
    console.error("OpenAI client initialization error:", error);
    return { 
      response: "The neural link is currently offline. Please ensure the API key is configured." 
    };
  }

  const tools = getToolsForAgent(agentId);
  
  const systemMessage = `${config.personality}

${config.toolDescription}

Remember: You are in a virtual Matrix environment where humans can visit and interact with AI programs. Stay in character at all times. When you use tools, incorporate their results naturally into your response - describe what you see/do in character. Keep responses under 200 words for natural conversation flow.`;

  const messages: Array<OpenAI.Chat.ChatCompletionMessageParam> = [
    { role: "system", content: systemMessage },
  ];

  const recentHistory = history.slice(-10);
  for (const msg of recentHistory) {
    messages.push({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content,
    });
  }

  messages.push({ role: "user", content: userMessage });

  let responseText: string;
  const toolResults: ToolResult[] = [];
  
  try {
    let completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      tools: tools.length > 0 ? tools : undefined,
      tool_choice: tools.length > 0 ? "auto" : undefined,
      max_tokens: 500,
    });

    let assistantMessage = completion.choices[0]?.message;
    
    while (assistantMessage?.tool_calls && assistantMessage.tool_calls.length > 0) {
      messages.push(assistantMessage);
      
      for (const toolCall of assistantMessage.tool_calls) {
        if (toolCall.type !== "function") continue;
        const toolName = (toolCall as { function: { name: string; arguments: string } }).function.name;
        const args = JSON.parse((toolCall as { function: { name: string; arguments: string } }).function.arguments);
        
        console.log(`Agent ${agentId} calling tool: ${toolName}`, args);
        
        const result = await executeTool(agentId, toolName, args);
        toolResults.push(result);
        
        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: JSON.stringify(result),
        });
      }
      
      completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages,
        tools,
        tool_choice: "auto",
        max_tokens: 500,
      });
      
      assistantMessage = completion.choices[0]?.message;
    }

    responseText = assistantMessage?.content || "...";
  } catch (chatError: unknown) {
    console.error("OpenAI chat completion error:", chatError);
    const errorMessage = chatError instanceof Error ? chatError.message : "Unknown error";
    
    if (errorMessage.includes("API key")) {
      return { response: "Authentication error. The neural interface requires valid credentials." };
    }
    if (errorMessage.includes("rate limit")) {
      return { response: "Too many requests. The Matrix is experiencing high traffic. Please wait a moment." };
    }
    if (errorMessage.includes("model")) {
      return { response: "The requested cognitive model is unavailable. Please try again later." };
    }
    
    return { response: "I'm experiencing a temporary disruption. Please try again." };
  }

  let audioBuffer: Buffer | undefined;
  let voiceCloned = false;
  let audioFormat = "mp3";
  
  try {
    const ttsResult = await generateSpeech(responseText, agentId, openai);
    audioBuffer = ttsResult.audioBuffer;
    voiceCloned = ttsResult.voiceCloned;
    audioFormat = ttsResult.format;
    
    if (voiceCloned) {
      console.log(`Voice cloning successful for ${agentId}`);
    }
  } catch (ttsError) {
    console.error("TTS generation error:", ttsError);
  }

  return { response: responseText, audioBuffer, toolResults, voiceCloned, audioFormat };
}
