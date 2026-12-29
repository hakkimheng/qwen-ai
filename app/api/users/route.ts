import { getRequestSession } from "@/lib/auth";
import { isEnvAdminUsername } from "@/lib/env-admin";
import { hashPassword } from "@/lib/password";
import { findUserById, listManagedUsers, listUsers, saveUsers } from "@/lib/user-store";
import {
  normalizeUsername,
  toPublicUser,
  validatePassword,
  validateUsername,
  type UserRecord,
  type UserRole,
} from "@/lib/user-types";

async function requireAdmin(request: Request) {
  const session = await getRequestSession(request);
  if (!session) return { error: Response.json({ error: "Unauthorized" }, { status: 401 }) };

  const user = await findUserById(session.id);
  if (!user || user.role !== "admin") {
    return { error: Response.json({ error: "Admin access required." }, { status: 403 }) };
  }

  return { user };
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

  const users = await listManagedUsers();
  return Response.json({ users: users.map(toPublicUser) });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if ("error" in auth) return auth.error;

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
  const role: UserRole =
    body && typeof body === "object" && "role" in body && body.role === "admin"
      ? "admin"
      : "user";

  const usernameError = validateUsername(username);
  if (usernameError) return Response.json({ error: usernameError }, { status: 400 });
  const passwordError = validatePassword(password);
  if (passwordError) return Response.json({ error: passwordError }, { status: 400 });
  if (isEnvAdminUsername(username)) {
    return Response.json({ error: "That username is reserved for the env admin." }, { status: 409 });
  }

  const users = await listUsers();
  if (users.some((user) => user.username === username)) {
    return Response.json({ error: "That username is already taken." }, { status: 409 });
  }

  const user: UserRecord = {
    id: crypto.randomUUID(),
    username,
    passwordHash: await hashPassword(password),
    role,
    createdAt: Date.now(),
  };

  await saveUsers([...users, user]);
  return Response.json({ user: toPublicUser(user) });
}
