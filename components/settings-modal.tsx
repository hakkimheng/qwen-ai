"use client";

import { X } from "lucide-react";
import { useEffect } from "react";
import { DEFAULT_SYSTEM_PROMPT } from "@/lib/constants";
import type { ChatSettings } from "@/lib/types";

interface SettingsModalProps {
  open: boolean;
  settings: ChatSettings;
  onChange: (settings: ChatSettings) => void;
  onClose: () => void;
  onClearChats: () => void;
}

export function SettingsModal({
  open,
  settings,
  onChange,
  onClose,
  onClearChats,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        aria-label="Close settings"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="relative z-10 w-full max-w-lg rounded-2xl border border-white/10 bg-[#121417] p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-title" className="text-base font-semibold text-zinc-100">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <label className="mb-2 block text-sm font-medium text-zinc-300" htmlFor="system-prompt">
          System prompt
        </label>
        <textarea
          id="system-prompt"
          value={settings.systemPrompt}
          onChange={(event) =>
            onChange({ ...settings, systemPrompt: event.target.value })
          }
          rows={5}
          className="mb-2 w-full resize-y rounded-xl border border-white/10 bg-[#0b0d10] px-3 py-2.5 text-sm text-zinc-100 outline-none ring-teal-400/40 placeholder:text-zinc-600 focus:ring-2"
        />
        <button
          type="button"
          onClick={() => onChange({ ...settings, systemPrompt: DEFAULT_SYSTEM_PROMPT })}
          className="mb-5 text-xs text-zinc-500 transition hover:text-zinc-300"
        >
          Reset to default
        </button>

        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between text-sm">
            <label htmlFor="temperature" className="font-medium text-zinc-300">
              Temperature
            </label>
            <span className="font-mono text-xs text-zinc-400">
              {settings.temperature.toFixed(1)}
            </span>
          </div>
          <input
            id="temperature"
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={settings.temperature}
            onChange={(event) =>
              onChange({
                ...settings,
                temperature: Number(event.target.value),
              })
            }
            className="w-full accent-teal-400"
          />
          <div className="mt-1 flex justify-between text-[11px] text-zinc-500">
            <span>Precise</span>
            <span>Creative</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearChats}
          className="w-full rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2.5 text-sm font-medium text-red-300 transition hover:bg-red-500/15"
        >
          Clear all chats
        </button>
      </div>
    </div>
  );
}
