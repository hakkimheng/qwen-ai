import { createSessionToken, isAuthConfigured, serializeSessionCookie } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { listUsers, saveUsers } from "@/lib/user-store";
import {
  normalizeUsername,
  toPublicUser,
  validatePassword,
  validateUsername,
  type UserRecord,
} from "@/lib/user-types";

export async function POST(request: Request) {
  if (!isAuthConfigured()) {
    return Response.json(
      { error: "Set AUTH_SECRET before creating the first user." },
      { status: 500 },
    );
  }

  const existing = await listUsers();
  if (existing.length > 0) {
    return Response.json({ error: "Setup is already complete." }, { status: 409 });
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

  const usernameError = validateUsername(username);
  if (usernameError) return Response.json({ error: usernameError }, { status: 400 });
  const passwordError = validatePassword(password);
  if (passwordError) return Response.json({ error: passwordError }, { status: 400 });

  const user: UserRecord = {
    id: crypto.randomUUID(),
    username,
    passwordHash: await hashPassword(password),
    role: "admin",
    createdAt: Date.now(),
  };

  await saveUsers([user]);

  const token = await createSessionToken({ id: user.id, role: user.role });
  const response = Response.json({ ok: true, user: toPublicUser(user) });
  response.headers.append("Set-Cookie", serializeSessionCookie(token));
  return response;
}
