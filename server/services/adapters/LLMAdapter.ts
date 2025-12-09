import { BaseAdapter } from "./BaseAdapter";
import type { ServiceHealth, ServiceConfig, AgentContext } from "../types";
import type OpenAI from "openai";

export interface LLMConfig extends ServiceConfig {
  provider?: "openai" | "anthropic" | "local";
  model?: string;
  maxTokens?: number;
  temperature?: number;
  toolCallingEnabled?: boolean;
}

export interface LLMRequest {
  messages: OpenAI.Chat.ChatCompletionMessageParam[];
  tools?: OpenAI.Chat.ChatCompletionTool[];
  context?: AgentContext;
  stream?: boolean;
}

export interface LLMResponse {
  content: string;
  toolCalls?: Array<{
    id: string;
    name: string;
    arguments: Record<string, unknown>;
  }>;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  finishReason?: string;
}

export interface ToolResult {
  toolCallId: string;
  result: string;
  visualization?: string;
}

export class LLMAdapter extends BaseAdapter {
  private openaiClient?: OpenAI;
  private model: string;
  private maxTokens: number;
  private temperature: number;

  constructor(config: LLMConfig) {
    super(config);
    this.model = config.model || "gpt-4o";
    this.maxTokens = config.maxTokens || 1024;
    this.temperature = config.temperature || 0.8;
  }

  async initialize(): Promise<void> {
    console.log("[LLMAdapter] Initializing LLM interface...");
    
    if (!this.config.enabled) {
      this.updateHealth("offline", "LLM interface disabled in configuration");
      return;
    }

    const OpenAI = (await import("openai")).default;
    this.openaiClient = new OpenAI();

    const capabilities = ["chat_completion", "tool_calling", "streaming"];
    
    if (this.model.includes("gpt-4")) {
      capabilities.push("vision", "json_mode");
    }

    this.updateHealth("healthy", "LLM interface ready", capabilities);
    console.log("[LLMAdapter] LLM interface initialized with model:", this.model);
  }

  async shutdown(): Promise<void> {
    this.openaiClient = undefined;
    this.updateHealth("offline", "LLM interface shutdown");
  }

  async getHealth(): Promise<ServiceHealth> {
    return this.health;
  }

  async complete(request: LLMRequest): Promise<LLMResponse> {
    if (!this.openaiClient) {
      throw new Error("LLM adapter not initialized");
    }

    const response = await this.openaiClient.chat.completions.create({
      model: this.model,
      messages: request.messages,
      tools: request.tools,
      max_tokens: this.maxTokens,
      temperature: this.temperature,
    });

    const choice = response.choices[0];
    
    return {
      content: choice.message.content || "",
      toolCalls: choice.message.tool_calls?.map(tc => {
        const funcCall = tc as { id: string; function: { name: string; arguments: string } };
        return {
          id: funcCall.id,
          name: funcCall.function.name,
          arguments: JSON.parse(funcCall.function.arguments),
        };
      }),
      usage: response.usage ? {
        promptTokens: response.usage.prompt_tokens,
        completionTokens: response.usage.completion_tokens,
        totalTokens: response.usage.total_tokens,
      } : undefined,
      finishReason: choice.finish_reason,
    };
  }

  async completeWithTools(
    request: LLMRequest,
    toolExecutor: (name: string, args: Record<string, unknown>) => Promise<ToolResult>
  ): Promise<{ response: LLMResponse; toolResults: ToolResult[] }> {
    const toolResults: ToolResult[] = [];
    let messages = [...request.messages];
    let currentResponse = await this.complete({ ...request, messages });

    while (currentResponse.toolCalls && currentResponse.toolCalls.length > 0) {
      const assistantMessage = {
        role: "assistant" as const,
        content: currentResponse.content || null,
        tool_calls: currentResponse.toolCalls.map(tc => ({
          id: tc.id,
          type: "function" as const,
          function: { name: tc.name, arguments: JSON.stringify(tc.arguments) },
        })),
      };

      messages.push(assistantMessage as any);

      for (const toolCall of currentResponse.toolCalls) {
        const result = await toolExecutor(toolCall.name, toolCall.arguments);
        toolResults.push(result);

        messages.push({
          role: "tool" as const,
          content: result.result,
          name: toolCall.name,
        } as any);
      }

      currentResponse = await this.complete({ ...request, messages, tools: request.tools });
    }

    return { response: currentResponse, toolResults };
  }

  async *streamComplete(request: LLMRequest): AsyncGenerator<string, void, unknown> {
    if (!this.openaiClient) {
      throw new Error("LLM adapter not initialized");
    }

    const stream = await this.openaiClient.chat.completions.create({
      model: this.model,
      messages: request.messages,
      max_tokens: this.maxTokens,
      temperature: this.temperature,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }

  getModel(): string {
    return this.model;
  }

  setModel(model: string): void {
    this.model = model;
  }
}

export const createLLMAdapter = (config: Partial<LLMConfig> = {}): LLMAdapter => {
  return new LLMAdapter({
    enabled: config.enabled ?? true,
    provider: config.provider ?? "openai",
    model: config.model ?? "gpt-4o",
    maxTokens: config.maxTokens ?? 1024,
    temperature: config.temperature ?? 0.8,
    toolCallingEnabled: config.toolCallingEnabled ?? true,
  });
};
