import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { SESSION_COOKIE, isAuthConfigured, verifySessionToken } from "@/lib/auth";
import { listUsers } from "@/lib/user-store";

async function LoginGate() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) {
    redirect("/");
  }

  const configured = isAuthConfigured();
  const needsSetup = configured ? (await listUsers()).length === 0 : false;
  if (needsSetup) {
    redirect("/setup");
  }

  return <LoginForm configured={configured} needsSetup={needsSetup} />;
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-[#090b0d]" />}>
      <LoginGate />
    </Suspense>
  );
}
