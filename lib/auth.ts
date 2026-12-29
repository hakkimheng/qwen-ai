import { isEnvAdminConfigured } from "@/lib/env-admin";
import type { UserRole } from "@/lib/user-types";

export const SESSION_COOKIE = "qwen_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14;

export interface SessionUser {
  id: string;
  role: UserRole;
}

function getAuthSecret() {
  return process.env.AUTH_SECRET ?? "";
}

export function isAuthConfigured() {
  return Boolean(getAuthSecret()) && isEnvAdminConfigured();
}

function toBase64Url(bytes: ArrayBuffer) {
  const binary = String.fromCharCode(...new Uint8Array(bytes));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function safeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let i = 0; i < left.length; i += 1) {
    mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }
  return mismatch === 0;
}

async function hmacSign(secret: string, value: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(value),
  );
  return toBase64Url(signature);
}

export async function createSessionToken(user: SessionUser) {
  const secret = getAuthSecret();
  if (!secret) {
    throw new Error("AUTH_SECRET is not configured.");
  }

  const expiresAt = Date.now() + SESSION_MAX_AGE_SECONDS * 1000;
  const payload = `v2.${user.id}.${user.role}.${expiresAt}`;
  const signature = await hmacSign(secret, payload);
  return `${payload}.${signature}`;
}

export async function readSessionToken(
  token: string | undefined | null,
): Promise<SessionUser | null> {
  const secret = getAuthSecret();
  if (!secret || !token) return null;

  const parts = token.split(".");
  if (parts.length !== 5) return null;

  const [version, userId, role, expiresAt, signature] = parts;
  if (version !== "v2" || !userId || (role !== "admin" && role !== "user") || !expiresAt) {
    return null;
  }
  if (!Number.isFinite(Number(expiresAt)) || Number(expiresAt) < Date.now()) {
    return null;
  }

  const expected = await hmacSign(secret, `${version}.${userId}.${role}.${expiresAt}`);
  if (!safeEqual(signature ?? "", expected)) return null;
  return { id: userId, role };
}

export async function verifySessionToken(token: string | undefined | null) {
  return Boolean(await readSessionToken(token));
}

export function readCookie(request: Request, name: string) {
  const header = request.headers.get("cookie");
  if (!header) return null;

  for (const part of header.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === name) {
      return decodeURIComponent(rest.join("="));
    }
  }

  return null;
}

export async function getRequestSession(request: Request) {
  if (!isAuthConfigured()) return null;
  return readSessionToken(readCookie(request, SESSION_COOKIE));
}

export async function isAuthenticatedRequest(request: Request) {
  return Boolean(await getRequestSession(request));
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function serializeSessionCookie(token: string) {
  const options = sessionCookieOptions();
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    `Path=${options.path}`,
    `Max-Age=${options.maxAge}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (options.secure) parts.push("Secure");
  return parts.join("; ");
}

export function serializeClearedSessionCookie() {
  const options = sessionCookieOptions();
  const parts = [
    `${SESSION_COOKIE}=`,
    `Path=${options.path}`,
    "Max-Age=0",
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (options.secure) parts.push("Secure");
  return parts.join("; ");
}
