"use client";

import { LockKeyhole } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";

export function LoginForm({
  configured,
  needsSetup,
}: {
  configured: boolean;
  needsSetup: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configured || pending) return;

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        setError(payload?.error || "Unable to sign in.");
        return;
      }

      const next = searchParams.get("next");
      router.replace(next && next.startsWith("/") ? next : "/");
      router.refresh();
    } catch {
      setError("Unable to sign in.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#090b0d] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121417] p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/15 text-teal-200">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-50">Qwen Coder</h1>
            <p className="text-sm text-zinc-500">Sign in with your username</p>
          </div>
        </div>

        {!configured ? (
          <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
            Set `AUTH_SECRET` in the environment before signing in.
          </p>
        ) : needsSetup ? (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">
              No users exist yet. Create the first admin account to get started.
            </p>
            <Link
              href="/setup"
              className="flex w-full items-center justify-center rounded-xl bg-teal-400 px-3 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-teal-300"
            >
              Create admin account
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="mb-2 block text-sm text-zinc-300">
                Username
              </label>
              <input
                id="username"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
                placeholder="Enter username"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-zinc-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
                placeholder="Enter password"
              />
            </div>
            {error ? (
              <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={!username || !password || pending}
              className="w-full rounded-xl bg-teal-400 px-3 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            >
              {pending ? "Signing in…" : "Sign in"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
