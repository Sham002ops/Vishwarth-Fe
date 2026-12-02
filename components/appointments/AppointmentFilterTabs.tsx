"use client";

import { cn } from "@/app/lib/utils";

export type AppointmentTabKey =
  | "all"
  | "upcoming"
  | "requests"
  | "completed"
  | "cancelled";

export interface AppointmentTabCounts {
  all: number;
  upcoming: number;
  requests: number;
  completed: number;
  cancelled: number;
}

interface AppointmentFilterTabsProps {
  activeTab: AppointmentTabKey;
  counts: AppointmentTabCounts;
  onChange: (tab: AppointmentTabKey) => void;
}

const TABS: Array<{ key: AppointmentTabKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "requests", label: "Requests" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled / No-Show" },
];

export function AppointmentFilterTabs({
  activeTab,
  counts,
  onChange,
}: AppointmentFilterTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter appointments"
      className="flex flex-wrap items-center gap-2"
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.key;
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
