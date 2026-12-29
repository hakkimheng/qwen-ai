import {
  DEFAULT_SYSTEM_PROMPT,
  DEFAULT_TEMPERATURE,
  LEGACY_STORAGE_KEYS,
  STORAGE_KEYS,
} from "@/lib/constants";
import type { ChatSession, ChatSettings } from "@/lib/types";

let storageUserId: string | null = null;

function canUseStorage() {
  return typeof window !== "undefined";
}

function scopedKey(key: string) {
  return `qwen-ui:${storageUserId}:${key}`;
}

export function setStorageUserId(userId: string) {
  storageUserId = userId;
}

export function hasStorageUser() {
  return Boolean(storageUserId);
}

export function migrateLegacyStorage() {
  if (!canUseStorage() || !storageUserId) return;

  const scopedChats = window.localStorage.getItem(scopedKey(STORAGE_KEYS.chats));
  if (scopedChats) {
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.chats);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.settings);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.activeChat);
    window.localStorage.removeItem(LEGACY_STORAGE_KEYS.sidebar);
    return;
  }

  const legacyChats = window.localStorage.getItem(LEGACY_STORAGE_KEYS.chats);
  if (!legacyChats) return;

  window.localStorage.setItem(scopedKey(STORAGE_KEYS.chats), legacyChats);

  const legacySettings = window.localStorage.getItem(LEGACY_STORAGE_KEYS.settings);
  if (legacySettings) {
    window.localStorage.setItem(scopedKey(STORAGE_KEYS.settings), legacySettings);
  }

  const legacyActive = window.localStorage.getItem(LEGACY_STORAGE_KEYS.activeChat);
  if (legacyActive) {
    window.localStorage.setItem(scopedKey(STORAGE_KEYS.activeChat), legacyActive);
  }

  const legacySidebar = window.localStorage.getItem(LEGACY_STORAGE_KEYS.sidebar);
  if (legacySidebar) {
    window.localStorage.setItem(scopedKey(STORAGE_KEYS.sidebar), legacySidebar);
  }

  window.localStorage.removeItem(LEGACY_STORAGE_KEYS.chats);
  window.localStorage.removeItem(LEGACY_STORAGE_KEYS.settings);
  window.localStorage.removeItem(LEGACY_STORAGE_KEYS.activeChat);
  window.localStorage.removeItem(LEGACY_STORAGE_KEYS.sidebar);
}

export function loadChats(): ChatSession[] {
  if (!canUseStorage() || !storageUserId) return [];
  try {
    const raw = window.localStorage.getItem(scopedKey(STORAGE_KEYS.chats));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ChatSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChats(chats: ChatSession[]) {
  if (!canUseStorage() || !storageUserId) return;
  window.localStorage.setItem(scopedKey(STORAGE_KEYS.chats), JSON.stringify(chats));
}

export function loadActiveChatId(): string | null {
  if (!canUseStorage() || !storageUserId) return null;
  return window.localStorage.getItem(scopedKey(STORAGE_KEYS.activeChat));
}

export function saveActiveChatId(id: string) {
  if (!canUseStorage() || !storageUserId) return;
  window.localStorage.setItem(scopedKey(STORAGE_KEYS.activeChat), id);
}

export function loadSettings(): ChatSettings {
  const fallback: ChatSettings = {
    systemPrompt: DEFAULT_SYSTEM_PROMPT,
    temperature: DEFAULT_TEMPERATURE,
  };

  if (!canUseStorage() || !storageUserId) return fallback;

  try {
    const raw = window.localStorage.getItem(scopedKey(STORAGE_KEYS.settings));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<ChatSettings>;
    const temperature =
      typeof parsed.temperature === "number"
        ? Math.min(1, Math.max(0, parsed.temperature))
        : DEFAULT_TEMPERATURE;

    return {
      systemPrompt:
        typeof parsed.systemPrompt === "string" && parsed.systemPrompt.trim()
          ? parsed.systemPrompt
          : DEFAULT_SYSTEM_PROMPT,
      temperature,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: ChatSettings) {
  if (!canUseStorage() || !storageUserId) return;
  window.localStorage.setItem(scopedKey(STORAGE_KEYS.settings), JSON.stringify(settings));
}

export function loadSidebarOpen(): boolean {
  if (!canUseStorage() || !storageUserId) return true;
  const raw = window.localStorage.getItem(scopedKey(STORAGE_KEYS.sidebar));
  return raw === null ? true : raw === "1";
}

export function saveSidebarOpen(open: boolean) {
  if (!canUseStorage() || !storageUserId) return;
  window.localStorage.setItem(scopedKey(STORAGE_KEYS.sidebar), open ? "1" : "0");
}

export function createId() {
  return crypto.randomUUID();
}

export function titleFromPrompt(content: string) {
  const compact = content.trim().replace(/\s+/g, " ");
  if (!compact) return "New chat";
  return compact.length > 42 ? `${compact.slice(0, 42)}…` : compact;
}
