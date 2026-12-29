import { connection } from "next/server";
import { isAuthenticatedRequest } from "@/lib/auth";
import { getQwenConfig, missingConfigError } from "@/lib/qwen-config";

const HEALTH_TIMEOUT_MS = 8_000;

export async function GET(request: Request) {
  await connection();

  if (!(await isAuthenticatedRequest(request))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { baseUrl, apiKey, model } = getQwenConfig();
  const configError = missingConfigError(baseUrl, apiKey);

  if (configError) {
    return Response.json({ ok: false, model, error: configError });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const upstream = await fetch(`${baseUrl}/api/tags`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      cache: "no-store",
    });

    if (upstream.status === 401) {
      return Response.json({
        ok: false,
        model,
        error: "Unauthorized: the Qwen API rejected the Bearer token.",
      });
    }

    if (upstream.status === 403) {
      return Response.json({
        ok: false,
        model,
        error: "Forbidden: access to the Qwen API was denied.",
      });
    }

    if (!upstream.ok) {
      return Response.json({
        ok: false,
        model,
        error: `Health check failed with status ${upstream.status}.`,
      });
    }

    return Response.json({ ok: true, model });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "AbortError";
    return Response.json({
      ok: false,
      model,
      error: timedOut
        ? "Health check timed out."
        : "Unable to reach the Qwen server.",
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
