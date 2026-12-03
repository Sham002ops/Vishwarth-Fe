"use client";

import { cn } from "@/app/lib/utils";

export type PatientFilterKey =
  | "all"
  | "active"
  | "male"
  | "female"
  | "other";

export interface PatientFilterCounts {
  all: number;
  active: number;
  male: number;
  female: number;
  other: number;
}

interface PatientFilterTabsProps {
  activeFilter: PatientFilterKey;
  counts: PatientFilterCounts;
  onChange: (filter: PatientFilterKey) => void;
}

const FILTER_TABS: Array<{ key: PatientFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "male", label: "Male" },
  { key: "female", label: "Female" },
  { key: "other", label: "Other / Unknown" },
];

export function PatientFilterTabs({
  activeFilter,
  counts,
  onChange,
}: PatientFilterTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter patients"
      data-guide="patients-filter-tabs"
      className="flex flex-wrap items-center gap-2"
    >
      {FILTER_TABS.map((tab) => {
        const isActive = activeFilter === tab.key;
        const count = counts[tab.key];

        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              isActive
                ? "bg-[#0F6B54] text-white shadow-[0_4px_14px_rgba(15,107,84,0.2)]"
                : "border border-slate-300/90 bg-white/85 text-slate-700 backdrop-blur-md hover:border-slate-400/80 hover:bg-white"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "text-[11px] font-semibold",
                isActive ? "text-emerald-100" : "text-slate-400"
              )}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
