export type ChatRole = "user" | "assistant" | "system";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatSettings {
  systemPrompt: string;
  temperature: number;
}

export interface HealthStatus {
  ok: boolean;
  model: string;
  error?: string;
}
