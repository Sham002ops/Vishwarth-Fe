"use client";

import { useMemo, useSyncExternalStore } from "react";
import {
  addDays,
  format,
  isSameDay,
  isValid,
  parseISO,
  startOfDay,
  subDays,
} from "date-fns";
import { CalendarDays } from "lucide-react";
import { cn } from "@/app/lib/utils";
import type { Appointment } from "@/app/types/fhir";

interface AppointmentDateStripProps {
  appointments: Appointment[];
  selectedDate: Date | null;
  onSelectDate: (date: Date | null) => void;
}

const emptySubscribe = () => () => {};

export function AppointmentDateStrip({
  appointments,
  selectedDate,
  onSelectDate,
}: AppointmentDateStripProps) {
  const clientTodayMs = useSyncExternalStore(
    emptySubscribe,
    () => startOfDay(new Date()).getTime(),
    () => 0
  );

  const today = useMemo(
    () => (clientTodayMs > 0 ? new Date(clientTodayMs) : null),
    [clientTodayMs]
  );

  const days = useMemo(() => {
    if (!today) return [];
    const start = subDays(today, 3);
    return Array.from({ length: 14 }).map((_, idx) => addDays(start, idx));
  }, [today]);

  const indicatorsByDayKey = useMemo(() => {
    const map = new Map<string, { hasBooked: boolean; hasPending: boolean }>();

    for (const appt of appointments) {
      if (!appt.start) continue;
      const parsed = parseISO(appt.start);
      if (!isValid(parsed)) continue;

      const key = format(parsed, "yyyy-MM-dd");
      const current = map.get(key) ?? { hasBooked: false, hasPending: false };

      if (["booked", "arrived", "checked-in"].includes(appt.status)) {
        current.hasBooked = true;
      } else if (["pending", "proposed", "waitlist"].includes(appt.status)) {
        current.hasPending = true;
      }

      map.set(key, current);
    }

    return map;
  }, [appointments]);

  return (
    <div
      data-guide="appointment-date-strip"
      className="flex flex-col gap-2.5 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-2 shrink-0">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-[#0F6B54]">
          <CalendarDays className="h-4 w-4" />
        </span>
        <button
          type="button"
          onClick={() => onSelectDate(null)}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer",
            selectedDate === null
              ? "bg-[#0F6B54] text-white shadow-xs"
              : "border border-white/80 bg-white/70 text-slate-600 hover:bg-white"
          )}
        >
          All Dates
        </button>
        {today ? (
          <button
            type="button"
            onClick={() => onSelectDate(today)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer",
              selectedDate !== null && isSameDay(selectedDate, today)
                ? "bg-emerald-100 text-[#0F6B54]"
                : "border border-white/80 bg-white/70 text-slate-600 hover:bg-white"
            )}
          >
            Today
          </button>
        ) : null}
      </div>

      {/* 14-Day Scrollable Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
        {days.map((day) => {
          const dayKey = format(day, "yyyy-MM-dd");
          const isToday = today ? isSameDay(day, today) : false;
          const isSelected = selectedDate ? isSameDay(day, selectedDate) : false;
          const indicators = indicatorsByDayKey.get(dayKey);

          return (
            <button
              key={dayKey}
              type="button"
              onClick={() => onSelectDate(isSelected ? null : day)}
              className={cn(
                "flex min-w-[52px] flex-col items-center rounded-2xl px-2.5 py-1.5 transition cursor-pointer",
                isSelected
                  ? "bg-[#0F6B54] text-white shadow-sm"
                  : isToday
                    ? "border border-[#0F6B54]/45 bg-emerald-50/90 text-[#0F6B54]"
                    : "border border-slate-300/80 bg-white/80 text-slate-700 hover:border-slate-400/80 hover:bg-white"
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-medium uppercase",
                  isSelected
                    ? "text-emerald-100"
                    : isToday
                      ? "text-[#0F6B54]"
                      : "text-slate-400"
                )}
              >
                {format(day, "EEE")}
              </span>
              <span className="text-sm font-bold leading-tight">
                {format(day, "d")}
              </span>
              <div className="mt-0.5 flex h-1.5 items-center gap-1">
                {indicators?.hasBooked ? (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isSelected ? "bg-emerald-200" : "bg-emerald-500"
                    )}
                  />
                ) : null}
                {indicators?.hasPending ? (
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isSelected ? "bg-amber-200" : "bg-amber-400"
                    )}
                  />
                ) : null}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
