import { isAuthConfigured } from "@/lib/auth";
import { listUsers } from "@/lib/user-store";

export async function GET() {
  if (!isAuthConfigured()) {
    return Response.json({
      configured: false,
      needsSetup: false,
    });
  }

  const users = await listUsers();
  return Response.json({
    configured: true,
    needsSetup: users.length === 0,
  });
}
