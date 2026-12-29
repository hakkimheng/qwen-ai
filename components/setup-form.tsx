"use client";

import { ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export function SetupForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!configured || pending) return;
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error || "Unable to create the admin account.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Unable to create the admin account.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#090b0d] px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#121417] p-6 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/15 text-teal-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-zinc-50">Create admin</h1>
            <p className="text-sm text-zinc-500">This first account can add other users</p>
          </div>
        </div>

        {!configured ? (
          <p className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
            Set `AUTH_SECRET` in the environment before creating users.
          </p>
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
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-2 block text-sm text-zinc-300">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
              />
            </div>
            <div>
              <label htmlFor="confirm" className="mb-2 block text-sm text-zinc-300">
                Confirm password
              </label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
              />
            </div>
            {error ? (
              <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={!username || !password || !confirm || pending}
              className="w-full rounded-xl bg-teal-400 px-3 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            >
              {pending ? "Creating…" : "Create admin account"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
