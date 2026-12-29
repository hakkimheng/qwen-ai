import { isAuthenticatedRequest } from "@/lib/auth";
import { getQwenConfig, missingConfigError } from "@/lib/qwen-config";
import type { ChatRole } from "@/lib/types";

const CONNECT_TIMEOUT_MS = 45_000;

type IncomingMessage = {
  role: ChatRole;
  content: string;
};

function jsonError(status: number, error: string) {
  return Response.json({ error }, { status });
}

function isChatRole(value: unknown): value is ChatRole {
  return value === "user" || value === "assistant" || value === "system";
}

export async function POST(request: Request) {
  if (!(await isAuthenticatedRequest(request))) {
    return jsonError(401, "Unauthorized");
  }

  const { baseUrl, apiKey, model } = getQwenConfig();
  const configError = missingConfigError(baseUrl, apiKey);
  if (configError) {
    return jsonError(500, configError);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "Invalid JSON body.");
  }

  if (!body || typeof body !== "object") {
    return jsonError(400, "Request body must be an object.");
  }

  const { messages, systemPrompt, temperature } = body as {
    messages?: unknown;
    systemPrompt?: unknown;
    temperature?: unknown;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return jsonError(400, "messages must be a non-empty array.");
  }

  const normalized: IncomingMessage[] = [];
  for (const item of messages) {
    if (
      !item ||
      typeof item !== "object" ||
      !("role" in item) ||
      !("content" in item) ||
      !isChatRole(item.role) ||
      typeof item.content !== "string"
    ) {
      return jsonError(400, "Each message must include a valid role and content.");
    }
    normalized.push({ role: item.role, content: item.content });
  }

  const outbound = [...normalized];
  if (typeof systemPrompt === "string" && systemPrompt.trim()) {
    outbound.unshift({ role: "system", content: systemPrompt.trim() });
  }

  let temp = 0.2;
  if (typeof temperature === "number" && Number.isFinite(temperature)) {
    temp = Math.min(1, Math.max(0, temperature));
  }

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), CONNECT_TIMEOUT_MS);
  const signal = AbortSignal.any([request.signal, timeoutController.signal]);

  try {
    const upstream = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: outbound,
        temperature: temp,
        stream: true,
      }),
      signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    if (!upstream.ok) {
      const details = (await upstream.text().catch(() => "")).trim();

      if (upstream.status === 401) {
        return jsonError(401, "Unauthorized: the Qwen API rejected the Bearer token.");
      }
      if (upstream.status === 403) {
        return jsonError(403, "Forbidden: access to the Qwen API was denied.");
      }
      if (upstream.status === 502) {
        return jsonError(502, "Bad gateway: the Qwen server is unavailable.");
      }

      return jsonError(
        upstream.status,
        details || `Upstream request failed with status ${upstream.status}.`,
      );
    }

    if (!upstream.body) {
      return jsonError(502, "Upstream returned an empty stream.");
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    clearTimeout(timeoutId);

    if (request.signal.aborted) {
      return jsonError(499, "Request cancelled.");
    }

    if (error instanceof Error && error.name === "AbortError") {
      return jsonError(504, "The Qwen API timed out.");
    }

    return jsonError(502, "Failed to reach the Qwen API.");
  }
}
