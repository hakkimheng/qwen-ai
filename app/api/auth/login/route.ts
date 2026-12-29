import {
  createSessionToken,
  isAuthConfigured,
  serializeSessionCookie,
} from "@/lib/auth";
import { getEnvAdminCredentials } from "@/lib/env-admin";
import { safeEqualString, verifyPassword } from "@/lib/password";
import { findUserByUsername, getEnvAdminUser } from "@/lib/user-store";
import { normalizeUsername, toPublicUser } from "@/lib/user-types";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const attempts = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: Request) {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function tooManyAttempts(key: string) {
  const current = attempts.get(key);
  return Boolean(current && current.resetAt >= Date.now() && current.count >= MAX_ATTEMPTS);
}

function recordFailedAttempt(key: string) {
  const now = Date.now();
  const current = attempts.get(key);
  if (!current || current.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  current.count += 1;
}

export async function POST(request: Request) {
  if (!isAuthConfigured()) {
    return Response.json(
      {
        error:
          "Authentication is not configured. Set AUTH_SECRET, ADMIN_USERNAME, and ADMIN_PASSWORD.",
      },
      { status: 500 },
    );
  }

  const key = clientKey(request);
  if (tooManyAttempts(key)) {
    return Response.json(
      { error: "Too many login attempts. Try again later." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const username =
    body && typeof body === "object" && "username" in body && typeof body.username === "string"
      ? normalizeUsername(body.username)
      : "";
  const password =
    body && typeof body === "object" && "password" in body && typeof body.password === "string"
      ? body.password
      : "";

  const envAdmin = getEnvAdminCredentials();
  const isEnvAdminLogin = Boolean(envAdmin && username === envAdmin.username);
  const user = isEnvAdminLogin
    ? await getEnvAdminUser()
    : username
      ? await findUserByUsername(username)
      : null;
  const valid = isEnvAdminLogin
    ? Boolean(envAdmin && safeEqualString(password, envAdmin.password))
    : user
      ? await verifyPassword(password, user.passwordHash)
      : false;

  if (!user || !valid) {
    recordFailedAttempt(key);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return Response.json({ error: "Invalid username or password." }, { status: 401 });
  }

  attempts.delete(key);
  const token = await createSessionToken({ id: user.id, role: user.role });
  const response = Response.json({ ok: true, user: toPublicUser(user) });
  response.headers.append("Set-Cookie", serializeSessionCookie(token));
  return response;
}
