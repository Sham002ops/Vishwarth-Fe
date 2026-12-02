"use client";

import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/app/lib/utils";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
  enableShortcut?: boolean;
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search patients by name...",
  ariaLabel = "Search patients",
  className,
  enableShortcut = true,
}: SearchInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!enableShortcut) return;

    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [enableShortcut]);

  return (
    <div className={cn("relative flex items-center", className)}>
      <Search
        className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-slate-400"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="h-10 w-full rounded-full border border-slate-300/90 bg-white/85 pl-9 pr-16 text-xs text-slate-900 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-md placeholder:text-slate-400 focus:border-[#0F6B54] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B54]/15 sm:text-[13px]"
      />
      <div className="absolute right-2.5 flex items-center gap-1">
        {value ? (
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="rounded-full p-1 text-slate-400 transition-colors hover:bg-white/80 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
        {enableShortcut ? (
          <kbd className="hidden rounded-full border border-white/80 bg-white/60 px-2 py-0.5 font-sans text-[10px] font-medium text-slate-500 sm:inline-block">
            Ctrl + K
          </kbd>
        ) : null}
      </div>
    </div>
  );
}
