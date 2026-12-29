"use client";

import { PanelLeftOpen, Settings, Square } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ChatInput } from "@/components/chat-input";
import { EmptyState } from "@/components/empty-state";
import { MarkdownMessage } from "@/components/markdown-message";
import { SettingsModal } from "@/components/settings-modal";
import { Sidebar } from "@/components/sidebar";
import { UsersModal } from "@/components/users-modal";
import {
  bindClientStoreUser,
  createChatSession,
  getClientStoreSnapshot,
  getServerClientStoreSnapshot,
  subscribeClientStore,
  updateClientStore,
} from "@/lib/client-store";
import { DEFAULT_MODEL } from "@/lib/constants";
import { extractDelta, parseSseChunk } from "@/lib/sse";
import { createId, titleFromPrompt } from "@/lib/storage";
import type { ChatMessage, ChatSession, ChatSettings, HealthStatus } from "@/lib/types";
import type { PublicUser } from "@/lib/user-types";

function subscribeNoop() {
  return () => {};
}

function useIsClient() {
  return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

export function ChatApp() {
  const router = useRouter();
  const isClient = useIsClient();
  const store = useSyncExternalStore(
    subscribeClientStore,
    getClientStoreSnapshot,
    getServerClientStoreSnapshot,
  );
  const { chats, activeChatId, settings, sidebarOpen } = store;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<PublicUser | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottomRef = useRef(true);

  const activeChat = useMemo(
    () => chats.find((chat) => chat.id === activeChatId) ?? null,
    [chats, activeChatId],
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) {
          router.replace("/login");
          return null;
        }
        return (await response.json()) as { user?: PublicUser };
      })
      .then((payload) => {
        if (cancelled || !payload?.user) return;
        bindClientStoreUser(payload.user.id);
        setCurrentUser(payload.user);
      })
      .catch(() => {
        if (!cancelled) router.replace("/login");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    let cancelled = false;

    const loadHealth = () => {
      fetch("/api/health", { cache: "no-store" })
        .then(async (response) => {
          if (response.status === 401) {
            router.replace("/login");
            return null;
          }
          return (await response.json()) as HealthStatus;
        })
        .then((data) => {
          if (cancelled || !data) return;
          setHealth({
            ok: Boolean(data.ok),
            model: data.model || DEFAULT_MODEL,
            error: data.error,
          });
        })
        .catch(() => {
          if (cancelled) return;
          setHealth({
            ok: false,
            model: DEFAULT_MODEL,
            error: "Unable to reach the local health endpoint.",
          });
        });
    };

    loadHealth();
    const timer = window.setInterval(loadHealth, 20_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [router]);

  useEffect(() => {
    if (!stickToBottomRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [activeChat?.messages, streaming]);

  const updateChat = useCallback((chatId: string, updater: (chat: ChatSession) => ChatSession) => {
    updateClientStore((current) => ({
      ...current,
      chats: current.chats
        .map((chat) => (chat.id === chatId ? updater(chat) : chat))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    }));
  }, []);

  const handleNewChat = () => {
    if (streaming) return;
    if (activeChat && activeChat.messages.length === 0) {
      setInput("");
      setError(null);
      return;
    }
    const chat = createChatSession();
    updateClientStore((current) => ({
      ...current,
      chats: [chat, ...current.chats],
      activeChatId: chat.id,
    }));
    setInput("");
    setError(null);
  };

  const handleSelectChat = (id: string) => {
    if (streaming) return;
    updateClientStore((current) => ({ ...current, activeChatId: id }));
    setError(null);
  };

  const handleDeleteChat = (id: string) => {
    if (streaming && id === activeChatId) return;
    const target = chats.find((chat) => chat.id === id);
    if (!target || target.messages.length === 0) return;
    updateClientStore((current) => {
      const next = current.chats.filter((chat) => chat.id !== id);
      if (next.length === 0) {
        const empty = createChatSession();
        return { ...current, chats: [empty], activeChatId: empty.id };
      }
      return {
        ...current,
        chats: next,
        activeChatId: id === current.activeChatId ? next[0].id : current.activeChatId,
      };
    });
  };

  const handleClearChats = () => {
    if (streaming) abortRef.current?.abort();
    const empty = createChatSession();
    updateClientStore((current) => ({
      ...current,
      chats: [empty],
      activeChatId: empty.id,
    }));
    setSettingsOpen(false);
    setError(null);
  };

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
  };

  const sendMessage = async (raw: string) => {
    const content = raw.trim();
    if (!content || streaming || !activeChat) return;

    const chatId = activeChat.id;
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      content,
    };
    const assistantMessage: ChatMessage = {
      id: createId(),
      role: "assistant",
      content: "",
    };

    const history = [...activeChat.messages, userMessage];
    stickToBottomRef.current = true;
    setInput("");
    setError(null);
    setStreaming(true);

    updateChat(chatId, (chat) => ({
      ...chat,
      title: chat.messages.length === 0 ? titleFromPrompt(content) : chat.title,
      messages: [...history, assistantMessage],
      updatedAt: Date.now(),
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history.map(({ role, content: messageContent }) => ({
            role,
            content: messageContent,
          })),
          systemPrompt: settings.systemPrompt,
          temperature: settings.temperature,
        }),
        signal: controller.signal,
      });

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error || `Request failed with status ${response.status}.`);
      }

      if (!response.body) {
        throw new Error("The server returned an empty stream.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseSseChunk(buffer);
        buffer = parsed.rest;

        for (const event of parsed.events) {
          const delta = extractDelta(event);
          if (!delta) continue;
          assistantText += delta;
          const snapshot = assistantText;
          updateChat(chatId, (chat) => ({
            ...chat,
            messages: chat.messages.map((message) =>
              message.id === assistantMessage.id
                ? { ...message, content: snapshot }
                : message,
            ),
            updatedAt: Date.now(),
          }));
        }
      }

      if (!assistantText) {
        updateChat(chatId, (chat) => ({
          ...chat,
          messages: chat.messages.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, content: "The model returned an empty response." }
              : message,
          ),
        }));
      }
    } catch (caught) {
      if (controller.signal.aborted) {
        updateChat(chatId, (chat) => ({
          ...chat,
          messages: chat.messages.filter(
            (message) => message.id !== assistantMessage.id || message.content.trim(),
          ),
        }));
      } else {
        const message =
          caught instanceof Error ? caught.message : "Something went wrong while generating.";
        setError(message);
        updateChat(chatId, (chat) => ({
          ...chat,
          messages: chat.messages.map((item) =>
            item.id === assistantMessage.id
              ? { ...item, content: item.content || `Error: ${message}` }
              : item,
          ),
        }));
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  if (!isClient || !currentUser) {
    return <div className="h-dvh bg-[#090b0d]" />;
  }

  const messages = activeChat?.messages ?? [];
  const newChatDisabled = streaming || messages.length === 0;

  return (
    <div className="flex h-dvh overflow-hidden bg-[#090b0d] text-zinc-100">
      <Sidebar
        open={sidebarOpen}
        chats={chats.filter((chat) => chat.messages.length > 0 || chat.id === activeChatId)}
        activeChatId={activeChatId}
        health={health}
        username={currentUser.username}
        isAdmin={currentUser.role === "admin"}
        newChatDisabled={newChatDisabled}
        onNewChat={handleNewChat}
        onSelectChat={handleSelectChat}
        onDeleteChat={handleDeleteChat}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenUsers={() => setUsersOpen(true)}
        onLogout={() => {
          void fetch("/api/auth/logout", { method: "POST" }).finally(() => {
            router.replace("/login");
            router.refresh();
          });
        }}
        onToggle={() =>
          updateClientStore((current) => ({
            ...current,
            sidebarOpen: !current.sidebarOpen,
          }))
        }
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3">
          <div className="flex items-center gap-2">
            {!sidebarOpen ? (
              <button
                type="button"
                onClick={() =>
                  updateClientStore((current) => ({ ...current, sidebarOpen: true }))
                }
                className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
                aria-label="Open sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            ) : null}
            <div>
              <p className="text-sm font-medium text-zinc-100">
                {activeChat?.title || "New chat"}
              </p>
              <p className="font-mono text-[11px] text-zinc-500">
                {health?.model || DEFAULT_MODEL}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {streaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:bg-white/5"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop generating
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="rounded-lg p-2 text-zinc-400 transition hover:bg-white/5 hover:text-white"
              aria-label="Open settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div
          ref={scrollRef}
          className="min-h-0 flex-1 overflow-y-auto"
          onScroll={() => {
            const el = scrollRef.current;
            if (!el) return;
            const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
            stickToBottomRef.current = distance < 96;
          }}
        >
          {messages.length === 0 ? (
            <EmptyState onPick={(prompt) => void sendMessage(prompt)} />
          ) : (
            <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
              {messages.map((message) => (
                <article key={message.id} className="flex flex-col gap-2">
                  <p className="text-[11px] font-medium tracking-wide text-zinc-500 uppercase">
                    {message.role === "user" ? "You" : "Qwen"}
                  </p>
                  {message.role === "user" ? (
                    <div className="rounded-2xl bg-white/5 px-4 py-3 text-[15px] leading-7 whitespace-pre-wrap text-zinc-100">
                      {message.content}
                    </div>
                  ) : (
                    <div className="px-1">
                      <MarkdownMessage content={message.content || (streaming ? "▍" : "")} />
                    </div>
                  )}
                </article>
              ))}
              {error ? (
                <p className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              ) : null}
            </div>
          )}
        </div>

        <ChatInput
          value={input}
          streaming={streaming}
          onChange={setInput}
          onSend={() => void sendMessage(input)}
          onStop={stopStreaming}
        />
      </div>

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={(next: ChatSettings) =>
          updateClientStore((current) => ({ ...current, settings: next }))
        }
        onClose={() => setSettingsOpen(false)}
        onClearChats={handleClearChats}
      />
      <UsersModal
        open={usersOpen}
        currentUserId={currentUser.id}
        onClose={() => setUsersOpen(false)}
      />
    </div>
  );
}
