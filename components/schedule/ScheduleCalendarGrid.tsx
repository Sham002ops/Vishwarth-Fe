"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  addDays,
  addWeeks,
  differenceInMinutes,
  format,
  isSameDay,
  isValid,
  parseISO,
  startOfWeek,
  subDays,
  subWeeks,
} from "date-fns";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Pencil,
} from "lucide-react";
import { cn, isPastAppointment } from "@/app/lib/utils";
import type { Appointment } from "@/app/types/fhir";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

interface ScheduleCalendarGridProps {
  selectedDate: Date;
  today: Date | null;
  currentMinutesOfDay: number | null;
  viewMode: "daily" | "weekly";
  appointments: Appointment[];
  isLoading: boolean;
  onSelectDate: (date: Date) => void;
  onChangeViewMode: (mode: "daily" | "weekly") => void;
  onNewAppointment: () => void;
  onSelectAppointment: (appointment: Appointment) => void;
  onEditAppointment: (appointment: Appointment) => void;
}

const START_HOUR = 8; // 08:00 AM
const END_HOUR = 18; // 06:00 PM
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, idx) => START_HOUR + idx
);
const HOUR_HEIGHT_PX = 56;

function extractPatient(appt: Appointment): {
  patientId: string | null;
  patientName: string;
} {
  const p = appt.participant?.find((part) =>
    part.actor?.reference?.startsWith("Patient/")
  );
  if (!p?.actor) return { patientId: null, patientName: "Unknown Patient" };
  const ref = p.actor.reference ?? "";
  return {
    patientId: ref.startsWith("Patient/") ? ref.slice("Patient/".length) : null,
    patientName: p.actor.display?.trim() || "Unknown Patient",
  };
}

function getAppointmentStyle(status: string): string {
  if (status === "booked") {
    return "border-emerald-300/80 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100/90";
  }
  if (status === "checked-in" || status === "arrived") {
    return "border-sky-300/80 bg-sky-50/90 text-sky-950 hover:bg-sky-100/90";
  }
  if (["pending", "proposed", "waitlist"].includes(status)) {
    return "border-amber-300/80 bg-amber-50/90 text-amber-950 hover:bg-amber-100/90";
  }
  return "border-slate-200 bg-slate-100/85 text-slate-700 hover:bg-slate-200/80";
}

function formatHourLabel(hour: number): string {
  const period = hour >= 12 ? "PM" : "AM";
  const displayHour = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return `${String(displayHour).padStart(2, "0")}:00 ${period}`;
}

export function ScheduleCalendarGrid({
  selectedDate,
  today,
  currentMinutesOfDay,
  viewMode,
  appointments,
  isLoading,
  onSelectDate,
  onChangeViewMode,
  onNewAppointment,
  onSelectAppointment,
  onEditAppointment,
}: ScheduleCalendarGridProps) {
  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = useMemo(
    () => Array.from({ length: 7 }).map((_, idx) => addDays(weekStart, idx)),
    [weekStart]
  );

  const visibleAppointments = useMemo(
    () =>
      appointments.filter(
        (a) => a.status !== "cancelled" && a.status !== "entered-in-error"
      ),
    [appointments]
  );

  const dailyAppointments = useMemo(
    () =>
      visibleAppointments
        .filter((a) => {
          if (!a.start) return false;
          const parsed = parseISO(a.start);
          return isValid(parsed) && isSameDay(parsed, selectedDate);
        })
        .sort((a, b) => {
          const msA = a.start ? parseISO(a.start).getTime() : 0;
          const msB = b.start ? parseISO(b.start).getTime() : 0;
          return msA - msB;
        }),
    [visibleAppointments, selectedDate]
  );

  function handlePrev() {
    onSelectDate(
      viewMode === "weekly"
        ? subWeeks(selectedDate, 1)
        : subDays(selectedDate, 1)
    );
  }

  function handleNext() {
    onSelectDate(
      viewMode === "weekly"
        ? addWeeks(selectedDate, 1)
        : addDays(selectedDate, 1)
    );
  }

  const headerTitle =
    viewMode === "weekly"
      ? `${format(weekDays[0], "MMM d")} – ${format(weekDays[6], "MMM d, yyyy")}`
      : format(selectedDate, "EEEE, MMM d, yyyy");

  const currentTimeTopPx =
    currentMinutesOfDay !== null &&
    currentMinutesOfDay >= START_HOUR * 60 &&
    currentMinutesOfDay <= (END_HOUR + 1) * 60
      ? ((currentMinutesOfDay - START_HOUR * 60) / 60) * HOUR_HEIGHT_PX
      : null;

  return (
    <Card
      padding="none"
      data-guide="schedule-calendar-grid"
      className="overflow-hidden"
    >
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/60 bg-white/40 px-5 py-3.5">
        <div className="flex items-center gap-2">
          {today ? (
            <button
              type="button"
              onClick={() => onSelectDate(today)}
              className="rounded-full border border-white/80 bg-white/75 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-white hover:text-[#0F6B54] cursor-pointer"
            >
              Today
            </button>
          ) : null}

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/70 text-slate-600 transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/80 bg-white/70 text-slate-600 transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <h2 className="ml-1 text-sm font-bold text-slate-900">
            {headerTitle}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Daily | Weekly Toggle */}
          <div
            role="tablist"
            aria-label="Schedule view mode"
            data-guide="schedule-view-toggle"
            className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/60 p-1"
          >
            {(["daily", "weekly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={viewMode === mode}
                onClick={() => onChangeViewMode(mode)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium capitalize transition cursor-pointer",
                  viewMode === mode
                    ? "bg-[#0F6B54] text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onNewAppointment}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F6B54] px-3.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(15,107,84,0.22)] transition hover:bg-[#0B5341] cursor-pointer"
          >
            <CalendarPlus className="h-3.5 w-3.5" />+ New Appointment
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="p-6" aria-busy="true">
          <div className="h-[460px] animate-pulse rounded-2xl bg-white/50" />
        </div>
      ) : viewMode === "weekly" ? (
        /* Weekly 7-Day Time-Slot Grid */
        <div className="overflow-x-auto">
          <div className="min-w-[780px]">
            {/* Day Column Headers */}
            <div className="grid grid-cols-[72px_repeat(7,minmax(0,1fr))] border-b border-slate-300 bg-white/40">
              <div className="p-2 text-center text-[10px] font-medium uppercase text-slate-500">
                Time
              </div>
              {weekDays.map((day) => {
                const isToday = today ? isSameDay(day, today) : false;
                return (
                  <button
                    key={format(day, "yyyy-MM-dd")}
                    type="button"
                    onClick={() => {
                      onSelectDate(day);
                      onChangeViewMode("daily");
                    }}
                    className={cn(
                      "flex flex-col items-center border-l border-slate-300/80 py-2 transition hover:bg-white/60 cursor-pointer",
                      isToday && "bg-emerald-50/75"
                    )}
                  >
                    <span
                      className={cn(
                        "text-[10px] font-semibold uppercase",
                        isToday ? "text-[#0F6B54]" : "text-slate-400"
                      )}
                    >
                      {format(day, "EEE")}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold",
                        isToday
                          ? "bg-[#0F6B54] text-white"
                          : "text-slate-800"
                      )}
                    >
                      {format(day, "d")}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Grid Body */}
            <div className="relative grid grid-cols-[72px_repeat(7,minmax(0,1fr))]">
              {/* Left Hour Labels */}
              <div>
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    style={{ height: `${HOUR_HEIGHT_PX}px` }}
                    className="border-b border-slate-300/80 pr-2 pt-1 text-right text-[10px] font-medium text-slate-500"
                  >
                    {formatHourLabel(hour)}
                  </div>
                ))}
              </div>

              {/* 7 Day Columns */}
              {weekDays.map((day) => {
                const isToday = today ? isSameDay(day, today) : false;
                const dayAppts = visibleAppointments.filter((a) => {
                  if (!a.start) return false;
                  const parsed = parseISO(a.start);
                  return isValid(parsed) && isSameDay(parsed, day);
                });

                return (
                  <div
                    key={format(day, "yyyy-MM-dd")}
                    className={cn(
                      "relative border-l border-slate-300/80",
                      isToday && "bg-emerald-50/20"
                    )}
                    style={{ height: `${HOURS.length * HOUR_HEIGHT_PX}px` }}
                  >
                    {/* Hourly grid lines */}
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: `${HOUR_HEIGHT_PX}px` }}
                        className="border-b border-slate-300/80"
                      />
                    ))}

                    {/* Current-time indicator on Today */}
                    {isToday && currentTimeTopPx !== null ? (
                      <div
                        aria-hidden="true"
                        style={{ top: `${currentTimeTopPx}px` }}
                        className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                      >
                        <span className="h-2 w-2 -ml-1 rounded-full bg-rose-500" />
                        <span className="h-[1.5px] flex-1 bg-rose-500/80" />
                      </div>
                    ) : null}

                    {/* Appointment Blocks */}
                    {dayAppts.map((appt, idx) => {
                      const parsedStart = parseISO(appt.start!);
                      const parsedEnd = appt.end ? parseISO(appt.end) : null;
                      const startMinutes =
                        parsedStart.getHours() * 60 + parsedStart.getMinutes();
                      const clampedStart = Math.max(
                        START_HOUR * 60,
                        Math.min((END_HOUR + 0.5) * 60, startMinutes)
                      );
                      const durationMin =
                        appt.minutesDuration ??
                        (parsedEnd && isValid(parsedEnd)
                          ? Math.max(
                              20,
                              differenceInMinutes(parsedEnd, parsedStart)
                            )
                          : 30);

                      const topPx =
                        ((clampedStart - START_HOUR * 60) / 60) *
                        HOUR_HEIGHT_PX;
                      const heightPx = Math.max(
                        34,
                        (durationMin / 60) * HOUR_HEIGHT_PX - 2
                      );

                      const { patientName } = extractPatient(appt);

                      return (
                        <button
                          key={appt.id ?? `wk-appt-${idx}`}
                          type="button"
                          onClick={() => onSelectAppointment(appt)}
                          style={{
                            top: `${topPx}px`,
                            height: `${heightPx}px`,
                          }}
                          className={cn(
                            "absolute inset-x-1 z-20 overflow-hidden rounded-xl border px-2 py-1 text-left shadow-2xs transition cursor-pointer",
                            getAppointmentStyle(appt.status)
                          )}
                        >
                          <p className="truncate text-[11px] font-bold leading-tight">
                            {patientName}
                          </p>
                          <p className="truncate text-[10px] opacity-80">
                            {format(parsedStart, "hh:mm a")} ·{" "}
                            {appt.description?.trim() || "Visit"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Daily Focused Timeline */
        <div className="divide-y divide-slate-300/80 p-4">
          {dailyAppointments.length === 0 ? (
            <div className="py-14 text-center text-xs text-slate-500">
              No appointments scheduled for{" "}
              <span className="font-semibold text-slate-700">
                {format(selectedDate, "MMM d, yyyy")}
              </span>
              .
            </div>
          ) : (
            dailyAppointments.map((appt, idx) => {
              const parsedStart = parseISO(appt.start!);
              const parsedEnd = appt.end ? parseISO(appt.end) : null;
              const { patientId, patientName } = extractPatient(appt);
              const readOnly = isPastAppointment(appt);

              return (
                <div
                  key={appt.id ?? `daily-${idx}`}
                  onClick={() => onSelectAppointment(appt)}
                  className="flex flex-col justify-between gap-3 py-3 transition hover:bg-white/40 sm:flex-row sm:items-center cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-28 shrink-0">
                      <p className="text-xs font-bold text-slate-900">
                        {format(parsedStart, "hh:mm a")}
                      </p>
                      {parsedEnd && isValid(parsedEnd) ? (
                        <p className="text-[11px] text-slate-400">
                          to {format(parsedEnd, "hh:mm a")}
                        </p>
                      ) : null}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {patientName}
                        </p>
                        <Badge
                          color={
                            appt.status === "booked"
                              ? "emerald"
                              : appt.status === "checked-in" ||
                                  appt.status === "arrived"
                                ? "blue"
                                : ["pending", "proposed", "waitlist"].includes(
                                      appt.status
                                    )
                                  ? "amber"
                                  : "neutral"
                          }
                          className="capitalize"
                        >
                          {appt.status}
                        </Badge>
                      </div>
                      <p className="truncate text-xs text-slate-500">
                        {appt.description?.trim() || "Clinical Consultation"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {patientId ? (
                      <Link
                        href={`/patients/${encodeURIComponent(patientId)}`}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-emerald-50 px-3 text-xs font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white"
                      >
                        View Patient
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : null}
                    {!readOnly ? (
                      <button
                        type="button"
                        onClick={() => onEditAppointment(appt)}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-sky-50 px-3 text-xs font-semibold text-sky-700 transition hover:bg-sky-600 hover:text-white cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </Card>
  );
}
