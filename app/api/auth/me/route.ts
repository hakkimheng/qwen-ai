import { getRequestSession } from "@/lib/auth";
import { findUserById } from "@/lib/user-store";
import { toPublicUser } from "@/lib/user-types";

export async function GET(request: Request) {
  const session = await getRequestSession(request);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await findUserById(session.id);
  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  return Response.json({ user: toPublicUser(user) });
}
