import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SetupForm } from "@/components/setup-form";
import { SESSION_COOKIE, isAuthConfigured, verifySessionToken } from "@/lib/auth";
import { listUsers } from "@/lib/user-store";

async function SetupGate() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) {
    redirect("/");
  }

  const configured = isAuthConfigured();
  if (configured && (await listUsers()).length > 0) {
    redirect("/login");
  }

  return <SetupForm configured={configured} />;
}

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#090b0d]" />}>
      <SetupGate />
    </Suspense>
  );
}
