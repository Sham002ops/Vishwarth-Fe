"use client";

import { Sparkles } from "lucide-react";
import { useWalkthrough } from "@/components/walkthrough/WalkthroughProvider";

export function GuideSearchBar() {
  const { openDrawer } = useWalkthrough();

  return (
    <button
      type="button"
      onClick={() => openDrawer()}
      aria-label="Open Vishwarth Guide AI (Ctrl + /)"
      className="flex h-10 items-center gap-2 rounded-full border border-slate-300/90 bg-white/90 pl-1.5 pr-3 shadow-xs transition hover:bg-white cursor-pointer"
    >
      {/* Left Emerald Sparkles Orb */}
      <span
        aria-hidden="true"
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-[#0F6B54] to-teal-700 text-white"
      >
        <Sparkles className="h-3.5 w-3.5" />
      </span>

      {/* Concise Label */}
      <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
        Guide AI
      </span>

      {/* Desktop Shortcut Chip */}
      <kbd className="hidden items-center rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-sans text-[10px] font-medium text-slate-500 md:inline-flex">
        Ctrl /
      </kbd>
    </button>
  );
}
