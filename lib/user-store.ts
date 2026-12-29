import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";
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

export async function findUserByUsername(username: string) {
  const users = await listUsers();
  return users.find((user) => user.username === username) ?? null;
}

export async function findUserById(id: string) {
  const users = await listUsers();
  return users.find((user) => user.id === id) ?? null;
}
