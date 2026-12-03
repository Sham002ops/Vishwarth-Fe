"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  cn,
  formatPractitionerName,
  getPractitionerEmail,
  getPractitionerInitials,
  getPractitionerNpi,
} from "@/app/lib/utils";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { Avatar } from "@/components/ui/Avatar";
import { GuideSearchBar } from "@/components/walkthrough/GuideSearchBar";

export function TopHeader() {
  const { practitioners, activePractitioner, setActivePractitioner } =
    usePractitioner();

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const popoverContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPopoverOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        popoverContainerRef.current &&
        !popoverContainerRef.current.contains(event.target as Node)
      ) {
        setIsPopoverOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsPopoverOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPopoverOpen]);

  const activeName = activePractitioner
    ? formatPractitionerName(activePractitioner)
    : "Practitioner";
  const activeInitials = activePractitioner
    ? getPractitionerInitials(activePractitioner)
    : "PR";
  const activeEmail = activePractitioner
    ? getPractitionerEmail(activePractitioner)
    : null;
  const activeNpi = activePractitioner
    ? getPractitionerNpi(activePractitioner)
    : null;

  return (
    <header className="flex items-center justify-between gap-4 px-4 pt-5 pb-3 sm:px-6 lg:px-8">
      {/* Left: Global VISHWARTH Brand Lockup */}
      <Link
        href="/"
        className="flex shrink-0 items-baseline transition-opacity hover:opacity-90"
      >
        <span className="text-lg font-extrabold tracking-wider text-slate-900">
          VISHWARTH
        </span>
        <span className="ml-2 hidden text-xs font-medium text-slate-400 lg:inline">
          Practitioner Portal
        </span>
      </Link>

      {/* Right: Guide AI Pill + Practitioner Profile Popover */}
      <div className="flex items-center gap-2.5">
        <GuideSearchBar />

        <div ref={popoverContainerRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setIsPopoverOpen((prev) => !prev)}
          aria-expanded={isPopoverOpen}
          aria-haspopup="dialog"
          aria-label="Practitioner profile menu"
          className="flex items-center gap-1.5 rounded-full border border-slate-300/80 bg-white/80 py-1 pl-1 pr-2.5 shadow-2xs backdrop-blur-md transition-colors hover:bg-white cursor-pointer"
        >
          <Avatar initials={activeInitials} variant="solid-emerald" size="md" />
          <ChevronDown
            className={cn(
              "h-4 w-4 text-slate-500 transition-transform duration-150",
              isPopoverOpen && "rotate-180"
            )}
          />
        </button>

        {isPopoverOpen ? (
          <div
            role="dialog"
            aria-label="Practitioner profile and switcher"
            className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-white/90 bg-white/85 p-3 shadow-[0_20px_50px_rgba(15,107,84,0.14)] backdrop-blur-2xl"
          >
            {/* Top Section: Active Practitioner */}
            <div className="flex items-start gap-3 border-b border-[#E5EFEA]/80 pb-3">
              <Avatar
                initials={activeInitials}
                variant="solid-emerald"
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">
                  {activeName}
                </p>
                {activeEmail ? (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                    <Mail className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate">{activeEmail}</span>
                  </p>
                ) : null}
                {activeNpi ? (
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                    <ShieldCheck className="h-3 w-3 shrink-0 text-[#0F6B54]" />
                    <span className="font-mono">NPI: {activeNpi}</span>
                  </p>
                ) : null}
              </div>
            </div>

            {/* Primary Link */}
            <div className="py-2.5">
              <Link
                href="/profile"
                onClick={() => setIsPopoverOpen(false)}
                className="flex w-full items-center justify-between rounded-xl bg-[#0F6B54] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0B5341]"
              >
                <span>View Full Profile</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Switch Practitioner Section */}
            {practitioners.length > 1 ? (
              <div className="border-t border-[#E5EFEA]/80 pt-2.5">
                <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Switch Practitioner
                </p>
                <div className="max-h-48 space-y-1 overflow-y-auto pr-0.5">
                  {practitioners.map((prac, idx) => {
                    const name = formatPractitionerName(prac);
                    const initials = getPractitionerInitials(prac);
                    const isSelected =
                      Boolean(activePractitioner?.id) &&
                      prac.id === activePractitioner?.id;

                    return (
                      <button
                        key={prac.id ?? `prac-${idx}`}
                        type="button"
                        onClick={() => {
                          setActivePractitioner(prac);
                          setIsPopoverOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 rounded-xl px-2 py-1.5 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-emerald-50/90 text-[#0F6B54]"
                            : "text-slate-700 hover:bg-white/80"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Avatar
                            initials={initials}
                            variant={isSelected ? "solid-emerald" : "emerald"}
                            size="sm"
                            className="h-7 w-7 text-[11px]"
                          />
                          <span className="truncate text-xs font-medium">
                            {name}
                          </span>
                        </div>
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#0F6B54]" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
        </div>
      </div>
    </header>
  );
}
