export function parseSseChunk(buffer: string): {
  events: string[];
  rest: string;
} {
  const parts = buffer.split(/\r?\n/);
  const rest = parts.pop() ?? "";
  const events: string[] = [];

  for (const line of parts) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("data:")) {
      events.push(trimmed.slice(5).trim());
      continue;
    }
    if (trimmed.startsWith("{") || trimmed === "[DONE]") {
      events.push(trimmed);
    }
  }

  return { events, rest };
}

export function extractDelta(payload: string): string {
  if (!payload || payload === "[DONE]") return "";

  try {
    const json = JSON.parse(payload) as {
      choices?: Array<{
        delta?: { content?: string | null };
        message?: { content?: string | null };
      }>;
    };
    const choice = json.choices?.[0];
    return choice?.delta?.content ?? choice?.message?.content ?? "";
  } catch {
    return "";
  }
}
