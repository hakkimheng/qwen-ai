"use client";

import { LogOut, MessageSquarePlus, PanelLeftClose, Settings, Trash2, Users } from "lucide-react";
import type { ChatSession, HealthStatus } from "@/lib/types";

interface SidebarProps {
  open: boolean;
  chats: ChatSession[];
  activeChatId: string | null;
  health: HealthStatus | null;
  username?: string;
  isAdmin?: boolean;
  newChatDisabled?: boolean;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
  onOpenUsers: () => void;
  onLogout: () => void;
  onToggle: () => void;
}

export function Sidebar({
  open,
  chats,
  activeChatId,
  health,
  username,
  isAdmin = false,
  newChatDisabled = false,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onOpenSettings,
  onOpenUsers,
  onLogout,
  onToggle,
}: SidebarProps) {
  const model = health?.model ?? "qwen2.5-coder:3b";
  const online = Boolean(health?.ok);

  return (
    <>
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          aria-label="Close sidebar"
          onClick={onToggle}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col border-r border-white/[0.08] bg-[#0c0e11] transition-transform duration-200 md:static md:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full md:w-0 md:overflow-hidden md:border-r-0"
        }`}
      >
        <div className="flex items-center justify-between px-3 pt-3 pb-2">
          <div className="px-1">
            <p className="text-sm font-semibold tracking-tight text-zinc-100">Qwen Coder</p>
            <p className="text-[11px] text-zinc-500">
              {username ? `Signed in as ${username}` : "Self-hosted chat"}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={onNewChat}
            disabled={newChatDisabled}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-400/15 px-3 py-2.5 text-sm font-medium text-teal-200 transition hover:bg-teal-400/20 disabled:cursor-not-allowed disabled:bg-white/5 disabled:text-zinc-600"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {chats.length === 0 ? (
            <p className="px-2 py-6 text-center text-xs text-zinc-600">No chats yet</p>
          ) : (
            <ul className="space-y-1">
              {chats.map((chat) => {
                const active = chat.id === activeChatId;
                const canDelete = chat.messages.length > 0;
                return (
                  <li key={chat.id}>
                    <div
                      className={`group flex items-center rounded-lg ${
                        active ? "bg-white/[0.08]" : "hover:bg-white/5"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectChat(chat.id)}
                        className="min-w-0 flex-1 truncate px-3 py-2 text-left text-sm text-zinc-300"
                      >
                        {chat.title}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteChat(chat.id)}
                        disabled={!canDelete}
                        className="mr-1 rounded-md p-1.5 text-zinc-500 opacity-0 transition group-hover:opacity-100 hover:bg-white/10 hover:text-red-300 disabled:pointer-events-none disabled:opacity-0"
                        aria-label={`Delete ${chat.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-white/[0.08] p-3">
          <div className="mb-2 flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2">
            <span
              className={`h-2 w-2 rounded-full ${
                online ? "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" : "bg-red-400"
              }`}
              title={online ? "Server online" : health?.error || "Server offline"}
            />
            <span className="truncate font-mono text-[11px] text-zinc-400">{model}</span>
          </div>
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenUsers}
              className="mb-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
            >
              <Users className="h-4 w-4" />
              Users
            </button>
          ) : null}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
          >
            <Settings className="h-4 w-4" />
            Settings
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
