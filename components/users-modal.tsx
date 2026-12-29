"use client";

import { Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import type { PublicUser, UserRole } from "@/lib/user-types";

interface UsersModalProps {
  open: boolean;
  currentUserId: string;
  onClose: () => void;
}

export function UsersModal({ open, currentUserId, onClose }: UsersModalProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("user");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const loadUsers = () => {
    return fetch("/api/users", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | { users?: PublicUser[]; error?: string }
          | null;
        if (!response.ok) {
          setError(payload?.error || "Unable to load users.");
          return;
        }
        setUsers(payload?.users ?? []);
      })
      .catch(() => {
        setError("Unable to load users.");
      });
  };

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/users", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as
          | { users?: PublicUser[]; error?: string }
          | null;
        if (cancelled) return;
        if (!response.ok) {
          setError(payload?.error || "Unable to load users.");
          return;
        }
        setUsers(payload?.users ?? []);
      })
      .catch(() => {
        if (!cancelled) setError("Unable to load users.");
      });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const onCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, role }),
      });
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        setError(payload?.error || "Unable to create user.");
        return;
      }
      setUsername("");
      setPassword("");
      setRole("user");
      await loadUsers();
    } finally {
      setPending(false);
    }
  };

  const onDelete = async (id: string) => {
    setError(null);
    const response = await fetch(`/api/users/${id}`, { method: "DELETE" });
    const payload = (await response.json().catch(() => null)) as { error?: string } | null;
    if (!response.ok) {
      setError(payload?.error || "Unable to delete user.");
      return;
    }
    await loadUsers();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close users"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="users-title"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-[#121417] p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="users-title" className="text-base font-semibold text-zinc-100">
            Users
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close users"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={onCreate} className="mb-5 space-y-3 rounded-xl border border-white/10 p-3">
          <p className="text-sm font-medium text-zinc-200">Create user</p>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Username"
            className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
          />
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password (min 8 characters)"
            className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-zinc-100 outline-none ring-teal-400/40 focus:ring-2"
          />
          <select
            value={role}
            onChange={(event) => setRole(event.target.value as UserRole)}
            className="w-full rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2 text-sm text-zinc-100 outline-none"
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <button
            type="submit"
            disabled={!username || !password || pending}
            className="w-full rounded-xl bg-teal-400 px-3 py-2 text-sm font-medium text-zinc-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
          >
            {pending ? "Creating…" : "Create user"}
          </button>
        </form>

        {error ? (
          <p className="mb-3 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        ) : null}

        <ul className="max-h-64 space-y-2 overflow-y-auto">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex items-center justify-between rounded-xl border border-white/10 px-3 py-2"
            >
              <div>
                <p className="text-sm text-zinc-100">{user.username}</p>
                <p className="text-[11px] tracking-wide text-zinc-500 uppercase">{user.role}</p>
              </div>
              {user.id !== currentUserId ? (
                <button
                  type="button"
                  onClick={() => void onDelete(user.id)}
                  className="rounded-md p-1.5 text-zinc-500 transition hover:bg-white/10 hover:text-red-300"
                  aria-label={`Delete ${user.username}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
