"use client";

import { ArrowUp, Square } from "lucide-react";
import { useEffect, useRef } from "react";

interface ChatInputProps {
  value: string;
  disabled?: boolean;
  streaming: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
}

export function ChatInput({
  value,
  disabled,
  streaming,
  onChange,
  onSend,
  onStop,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [value]);

  return (
    <div className="border-t border-white/[0.08] bg-[#090b0d]/90 px-4 py-4 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-[#121417] px-3 py-2 shadow-[0_0_0_1px_rgba(255,255,255,0.02)]">
        <textarea
          ref={textareaRef}
          value={value}
          disabled={disabled}
          rows={1}
          placeholder="Ask a coding question…"
          className="max-h-[200px] min-h-[44px] flex-1 resize-none bg-transparent px-1 py-2.5 text-[15px] text-zinc-100 outline-none placeholder:text-zinc-600"
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!streaming) onSend();
            }
          }}
        />
        {streaming ? (
          <button
            type="button"
            onClick={onStop}
            className="mb-1 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-900 transition hover:bg-white"
            aria-label="Stop generating"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSend}
            disabled={!value.trim() || disabled}
            className="mb-1 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-400 text-zinc-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500"
            aria-label="Send message"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-zinc-600">
        Enter to send · Shift+Enter for a new line
      </p>
    </div>
  );
}
