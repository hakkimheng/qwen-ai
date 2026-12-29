import { DEFAULT_MODEL } from "@/lib/constants";

export function getQwenConfig() {
  const baseUrl = process.env.QWEN_BASE_URL?.replace(/\/$/, "") ?? "";
  const apiKey = process.env.QWEN_API_KEY ?? "";
  const model = process.env.QWEN_MODEL || DEFAULT_MODEL;

  return { baseUrl, apiKey, model };
}

export function missingConfigError(baseUrl: string, apiKey: string) {
  if (!baseUrl && !apiKey) {
    return "Server is missing QWEN_BASE_URL and QWEN_API_KEY.";
  }
  if (!baseUrl) return "Server is missing QWEN_BASE_URL.";
  if (!apiKey) return "Server is missing QWEN_API_KEY.";
  return null;
}
