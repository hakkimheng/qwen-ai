"use client";

import { STARTER_PROMPTS } from "@/lib/constants";

export function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center px-6 py-10">
      <div className="mb-8 text-center">
        <p className="mb-2 text-xs font-medium tracking-[0.2em] text-teal-300/80 uppercase">
          Qwen Coder
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-50">
          What should we build?
        </h1>
        <p className="mt-2 text-sm text-zinc-500">
          Ask for explanations, refactors, or a first draft of working code.
        </p>
      </div>
      <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-2">
        {STARTER_PROMPTS.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onPick(item.prompt)}
            className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-4 text-left transition hover:border-teal-400/30 hover:bg-white/5"
          >
            <p className="text-sm font-medium text-zinc-100">{item.title}</p>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-zinc-500">{item.prompt}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
