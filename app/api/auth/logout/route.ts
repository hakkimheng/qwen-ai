import { serializeClearedSessionCookie } from "@/lib/auth";

export async function POST() {
  const response = Response.json({ ok: true });
  response.headers.append("Set-Cookie", serializeClearedSessionCookie());
  return response;
}
