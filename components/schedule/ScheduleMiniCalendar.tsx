"use client";

import { useMemo } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, UserRound } from "lucide-react";
import {
  cn,
  formatPractitionerName,
  getPractitionerInitials,
} from "@/app/lib/utils";
import type { Appointment, Practitioner } from "@/app/types/fhir";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";

interface ScheduleMiniCalendarProps {
  selectedDate: Date;
  today: Date | null;
  appointments: Appointment[];
  activePractitioner: Practitioner | null;
  onSelectDate: (date: Date) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ScheduleMiniCalendar({
  selectedDate,
  today,
  appointments,
  activePractitioner,
  onSelectDate,
}: ScheduleMiniCalendarProps) {
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const calendarDays = useMemo(() => {
    const days: Date[] = [];
    let cursor = gridStart;
    while (cursor <= gridEnd) {
      days.push(cursor);
      cursor = addDays(cursor, 1);
    }
    return days;
  }, [gridStart, gridEnd]);

  const appointmentDays = useMemo(() => {
    const set = new Set<string>();
    for (const appt of appointments) {
      if (!appt.start) continue;
      const parsed = parseISO(appt.start);
      if (isValid(parsed)) {
        set.add(format(parsed, "yyyy-MM-dd"));
      }
    }
    return set;
  }, [appointments]);

  const practitionerName = activePractitioner
    ? formatPractitionerName(activePractitioner)
    : "Practitioner";
  const practitionerInitials = activePractitioner
    ? getPractitionerInitials(activePractitioner)
    : "PR";

  return (
    <div className="space-y-4">
      {/* Monthly Mini-Calendar */}
      <Card
        padding="md"
        data-guide="schedule-mini-calendar"
        className="space-y-3"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            {format(selectedDate, "MMMM yyyy")}
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectDate(subMonths(selectedDate, 1))}
              aria-label="Previous month"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-white/60 text-slate-600 transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(addMonths(selectedDate, 1))}
              aria-label="Next month"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-white/60 text-slate-600 transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase text-slate-400">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1">
              {day}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const inMonth = isSameMonth(day, selectedDate);
            const isToday = today ? isSameDay(day, today) : false;
            const isSelected = isSameDay(day, selectedDate);
            const hasAppointments = appointmentDays.has(key);

            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectDate(day)}
                className={cn(
                  "relative flex h-8 w-8 mx-auto flex-col items-center justify-center rounded-full text-xs font-medium transition cursor-pointer",
                  isToday
                    ? "bg-[#0F6B54] font-bold text-white shadow-xs"
                    : isSelected
                      ? "bg-emerald-50 font-bold text-[#0F6B54] ring-2 ring-[#0F6B54]"
                      : inMonth
                        ? "text-slate-700 hover:bg-white/80"
                        : "text-slate-300 hover:bg-white/40"
                )}
              >
                <span>{format(day, "d")}</span>
                {hasAppointments ? (
                  <span
                    className={cn(
                      "absolute bottom-0.5 h-1 w-1 rounded-full",
                      isToday ? "bg-emerald-200" : "bg-[#0F6B54]"
                    )}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Status Legend */}
      <Card padding="md" className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Status Legend
        </h3>
        <div className="space-y-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span>Booked</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            <span>Checked-In / Arrived</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span>Pending Request</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-400" />
            <span>Completed</span>
          </div>
        </div>
      </Card>

      {/* Active Practitioner Summary Pill */}
      <Card padding="sm" className="flex items-center gap-3">
        <Avatar
          initials={practitionerInitials}
          variant="solid-emerald"
          size="sm"
        />
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
            <UserRound className="h-3 w-3" />
            Active Schedule
          </p>
          <p className="truncate text-xs font-semibold text-slate-900">
            {practitionerName}
          </p>
        </div>
      </Card>
    </div>
  );
}
