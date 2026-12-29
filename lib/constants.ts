export const DEFAULT_SYSTEM_PROMPT =
  "You are a concise, helpful coding assistant. Give direct answers and clean code.";

export const DEFAULT_TEMPERATURE = 0.2;

export const DEFAULT_MODEL = "qwen2.5-coder:3b";

export const STORAGE_KEYS = {
  chats: "chats:v1",
  settings: "settings:v1",
  activeChat: "active-chat:v1",
  sidebar: "sidebar:v1",
} as const;

export const LEGACY_STORAGE_KEYS = {
  chats: "qwen-ui:chats:v1",
  settings: "qwen-ui:settings:v1",
  activeChat: "qwen-ui:active-chat:v1",
  sidebar: "qwen-ui:sidebar:v1",
} as const;

export const STARTER_PROMPTS = [
  {
    title: "Explain this function",
    prompt:
      "Explain this function clearly, including inputs, outputs, and edge cases:\n\n```ts\nfunction debounce<T extends (...args: never[]) => void>(fn: T, wait: number) {\n  let timer: ReturnType<typeof setTimeout> | undefined;\n  return (...args: Parameters<T>) => {\n    clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), wait);\n  };\n}\n```",
  },
  {
    title: "Write a Go Gin handler",
    prompt:
      "Write a Go Gin HTTP handler that accepts JSON, validates required fields, and returns structured error responses.",
  },
  {
    title: "Debug this Flutter widget",
    prompt:
      "Debug this Flutter widget. It rebuilds too often and the list jumps when new items load. Explain the cause and provide a fixed version.",
  },
  {
    title: "Refactor for readability",
    prompt:
      "Refactor this TypeScript for readability and type safety, and explain the important changes.",
  },
] as const;
