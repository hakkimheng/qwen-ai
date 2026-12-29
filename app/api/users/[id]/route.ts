import { getRequestSession } from "@/lib/auth";
import { findUserById, listUsers, saveUsers } from "@/lib/user-store";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getRequestSession(request);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const actor = await findUserById(session.id);
  if (!actor || actor.role !== "admin") {
    return Response.json({ error: "Admin access required." }, { status: 403 });
  }

  const { id } = await context.params;
  if (id === actor.id) {
    return Response.json({ error: "You cannot delete your own account." }, { status: 400 });
  }

  const users = await listUsers();
  const target = users.find((user) => user.id === id);
  if (!target) {
    return Response.json({ error: "User not found." }, { status: 404 });
  }

  const remainingAdmins = users.filter(
    (user) => user.role === "admin" && user.id !== id,
  );
  if (target.role === "admin" && remainingAdmins.length === 0) {
    return Response.json({ error: "At least one admin must remain." }, { status: 400 });
  }

  await saveUsers(users.filter((user) => user.id !== id));
  return Response.json({ ok: true });
}
