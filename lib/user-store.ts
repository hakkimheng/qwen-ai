import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
import {
  ENV_ADMIN_ID,
  getEnvAdminCredentials,
  isEnvAdminUsername,
} from "@/lib/env-admin";
import type { UserRecord } from "@/lib/user-types";

const FILE_PATH = path.join(process.cwd(), "data", "users.json");
const BLOB_PATH = "qwen-ui/users.json";

function shouldUseBlob() {
  return Boolean(
    process.env.BLOB_READ_WRITE_TOKEN ||
      process.env.BLOB_STORE_ID ||
      process.env.VERCEL,
  );
}

async function readBlobUsers(): Promise<UserRecord[]> {
  try {
    const result = await get(BLOB_PATH, { access: "private", useCache: false });
    if (!result || result.statusCode !== 200 || !result.stream) return [];
    const text = await new Response(result.stream).text();
    const parsed = JSON.parse(text) as UserRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeBlobUsers(users: UserRecord[]) {
  await put(BLOB_PATH, JSON.stringify(users), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

async function readFileUsers(): Promise<UserRecord[]> {
  try {
    const raw = await readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as UserRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeFileUsers(users: UserRecord[]) {
  await mkdir(path.dirname(FILE_PATH), { recursive: true });
  await writeFile(FILE_PATH, JSON.stringify(users, null, 2), "utf8");
}

export async function listUsers(): Promise<UserRecord[]> {
  return shouldUseBlob() ? readBlobUsers() : readFileUsers();
}

export async function saveUsers(users: UserRecord[]) {
  if (shouldUseBlob()) {
    await writeBlobUsers(users);
    return;
  }
  await writeFileUsers(users);
}

export async function getEnvAdminUser(): Promise<UserRecord | null> {
  const credentials = getEnvAdminCredentials();
  if (!credentials) return null;

  const users = await listUsers();
  const existing = users.find((user) => user.username === credentials.username);

  return {
    id: existing?.id ?? ENV_ADMIN_ID,
    username: credentials.username,
    passwordHash: "",
    role: "admin",
    createdAt: existing?.createdAt ?? 0,
  };
}

export async function findUserByUsername(username: string) {
  if (isEnvAdminUsername(username)) {
    return getEnvAdminUser();
  }

  const users = await listUsers();
  return users.find((user) => user.username === username) ?? null;
}

export async function findUserById(id: string) {
  const envAdmin = await getEnvAdminUser();
  if (envAdmin?.id === id) return envAdmin;

  const users = await listUsers();
  const user = users.find((entry) => entry.id === id) ?? null;
  if (user && envAdmin && user.username === envAdmin.username) {
    return null;
  }
  return user;
}

export async function listManagedUsers() {
  const envAdmin = await getEnvAdminUser();
  const users = await listUsers();
  const others = envAdmin
    ? users.filter((user) => user.username !== envAdmin.username)
    : users;
  return envAdmin ? [envAdmin, ...others] : others;
}
