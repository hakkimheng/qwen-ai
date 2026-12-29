import {
  DEFAULT_SYSTEM_PROMPT,
  DEFAULT_TEMPERATURE,
} from "@/lib/constants";
import {
  createId,
  loadActiveChatId,
  loadChats,
  loadSettings,
  loadSidebarOpen,
  hasStorageUser,
  migrateLegacyStorage,
  saveActiveChatId,
  saveChats,
  saveSettings,
  saveSidebarOpen,
  setStorageUserId,
} from "@/lib/storage";
import type { ChatSession, ChatSettings } from "@/lib/types";

export interface ClientStoreSnapshot {
  chats: ChatSession[];
  activeChatId: string | null;
  settings: ChatSettings;
  sidebarOpen: boolean;
}

const SERVER_SNAPSHOT: ClientStoreSnapshot = {
  chats: [],
  activeChatId: null,
  settings: {
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    temperature: DEFAULT_TEMPERATURE,
  },
  sidebarOpen: true,
};

const listeners = new Set<() => void>();
let snapshot: ClientStoreSnapshot | null = null;

function createEmptyChat(): ChatSession {
  const now = Date.now();
  return {
    id: createId(),
    title: "New chat",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function readSnapshot(): ClientStoreSnapshot {
  migrateLegacyStorage();
  const storedChats = loadChats().sort((a, b) => b.updatedAt - a.updatedAt);
  const chats = storedChats.length > 0 ? storedChats : [createEmptyChat()];
  const storedActive = loadActiveChatId();
  const activeChatId =
    chats.find((chat) => chat.id === storedActive)?.id ?? chats[0]?.id ?? null;

  if (storedChats.length === 0) {
    saveChats(chats);
  }
  if (activeChatId) {
    saveActiveChatId(activeChatId);
  }

  return {
    chats,
    activeChatId,
    settings: loadSettings(),
    sidebarOpen: loadSidebarOpen(),
  };
}

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeClientStore(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getClientStoreSnapshot() {
  if (!hasStorageUser()) {
    return SERVER_SNAPSHOT;
  }
  if (!snapshot) {
    snapshot = readSnapshot();
  }
  return snapshot;
}

export function getServerClientStoreSnapshot() {
  return SERVER_SNAPSHOT;
}

export function updateClientStore(
  updater: (current: ClientStoreSnapshot) => ClientStoreSnapshot,
) {
  const current = getClientStoreSnapshot();
  const next = updater(current);
  snapshot = next;
  saveChats(next.chats);
  if (next.activeChatId) saveActiveChatId(next.activeChatId);
  saveSettings(next.settings);
  saveSidebarOpen(next.sidebarOpen);
  emit();
}

export function createChatSession() {
  return createEmptyChat();
}

export function bindClientStoreUser(userId: string) {
  setStorageUserId(userId);
  snapshot = null;
  emit();
}
