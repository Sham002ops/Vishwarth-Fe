"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  addDays,
  format,
  isSameDay,
  isValid,
  parseISO,
  startOfDay,
  subDays,
} from "date-fns";
import {
  ArrowRight,
  Calendar,
  CalendarX,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn, getPatientInitials } from "@/app/lib/utils";
import type { Appointment } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Avatar, type AvatarVariant } from "@/components/ui/Avatar";

interface UpcomingAppointmentsCardProps {
  appointments: Appointment[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectAppointment?: (appointment: Appointment) => void;
}

const emptySubscribe = () => () => {};

const UPCOMING_STATUSES = new Set([
  "booked",
  "arrived",
  "checked-in",
  "pending",
  "proposed",
]);

const AVATAR_CYCLE: AvatarVariant[] = [
  "emerald",
  "blue",
  "indigo",
  "amber",
  "coral",
];

function getStatusAccentBarColor(status: string): string {
  if (status === "booked") return "bg-[#0F6B54]";
  if (status === "checked-in" || status === "arrived") return "bg-blue-500";
  return "bg-amber-400";
}

function extractPatientFromAppointment(appt: Appointment): {
  patientId: string | null;
  patientName: string;
} {
  const patientParticipant = appt.participant?.find((p) =>
    p.actor?.reference?.startsWith("Patient/")
  );

  if (!patientParticipant?.actor) {
    return { patientId: null, patientName: "Unknown Patient" };
  }

  const ref = patientParticipant.actor.reference ?? "";
  const patientId = ref.startsWith("Patient/")
    ? ref.slice("Patient/".length)
    : null;
  const patientName =
    patientParticipant.actor.display?.trim() || "Unknown Patient";

  return { patientId, patientName };
}

export function UpcomingAppointmentsCard({
  appointments,
  isLoading,
  error,
  onRetry,
  onSelectAppointment,
}: UpcomingAppointmentsCardProps) {
  const clientTodayMs = useSyncExternalStore(
    emptySubscribe,
    () => startOfDay(new Date()).getTime(),
    () => 0
  );
  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<
    string | null
  >(null);

  const activeDate = useMemo(
    () => customDate ?? (clientTodayMs > 0 ? new Date(clientTodayMs) : null),
    [customDate, clientTodayMs]
  );

  const filteredAppointments = useMemo(() => {
    if (!activeDate) return [];

    return appointments
      .filter((appt) => {
        if (!UPCOMING_STATUSES.has(appt.status)) return false;
        if (!appt.start) return false;
        const parsed = parseISO(appt.start);
        return isValid(parsed) && isSameDay(parsed, activeDate);
      })
      .sort((a, b) => {
        const msA = a.start ? parseISO(a.start).getTime() : 0;
        const msB = b.start ? parseISO(b.start).getTime() : 0;
        return msA - msB;
      });
  }, [appointments, activeDate]);

  return (
    <section
      id="schedule"
      aria-label="Upcoming Appointments"
      className="rounded-3xl border border-slate-300/90 bg-white/85 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl"
    >
      {/* Header */}
      <div className="mb-3.5 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50/90 text-orange-500">
            <Calendar className="h-4 w-4" />
          </span>
          <h2 className="truncate text-[15px] font-semibold text-slate-900">
            Upcoming Appointments
          </h2>
        </div>

        <Link
          href="/appointments?tab=upcoming"
          className="shrink-0 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F6B54]"
        >
          View all
        </Link>
      </div>

      {/* Interactive Date Navigation Pill */}
      <div className="mb-3.5 flex items-center justify-between rounded-full border border-slate-300/80 bg-white/90 px-3 py-2 shadow-2xs backdrop-blur-md">
        <button
          type="button"
          onClick={() => {
            if (activeDate) setCustomDate(subDays(activeDate, 1));
          }}
          aria-label="Previous day"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
          <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          <span>
            {activeDate
              ? format(activeDate, "EEEE, MMM d, yyyy")
              : "Loading date..."}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            if (activeDate) setCustomDate(addDays(activeDate, 1));
          }}
          aria-label="Next day"
          className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Error State */}
      {error ? (
        <Alert
          title="Unable to load appointments"
          message={error}
          onRetry={onRetry}
        />
      ) : null}

      {/* Loading Skeleton Rows */}
      {!error && isLoading ? (
        <div className="space-y-2" aria-busy="true">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-2xl bg-white/55 px-3 py-2.5"
            >
              <div className="h-8 w-10 animate-pulse rounded bg-slate-200/80" />
              <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200/80" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-28 animate-pulse rounded bg-slate-200/80" />
                <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty State */}
      {!error && !isLoading && filteredAppointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/40 px-4 py-10 text-center">
          <CalendarX className="h-6 w-6 text-slate-400" />
          <p className="mt-2 text-xs font-medium text-slate-600">
            No appointments scheduled for this date
          </p>
        </div>
      ) : null}

      {/* Live Appointment List */}
      {!error && !isLoading && filteredAppointments.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          {filteredAppointments.map((appt, index) => {
            const apptId = appt.id ?? `appt-${index}`;
            const isSelected = apptId === selectedAppointmentId;
            const parsedStart = appt.start ? parseISO(appt.start) : null;
            const timeText =
              parsedStart && isValid(parsedStart)
                ? format(parsedStart, "hh:mm")
                : "--:--";
            const periodText =
              parsedStart && isValid(parsedStart)
                ? format(parsedStart, "a")
                : "";
            const { patientName } =
              extractPatientFromAppointment(appt);
            const initials = getPatientInitials(patientName);
            const avatarVariant = AVATAR_CYCLE[index % AVATAR_CYCLE.length];
            const reason = appt.description?.trim() || "Clinical Visit";

            return (
              <div
                key={apptId}
                onClick={() => {
                  setSelectedAppointmentId(apptId);
                  onSelectAppointment?.(appt);
                }}
                className={cn(
                  "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition cursor-pointer",
                  isSelected
                    ? "border border-slate-300/90 bg-white shadow-xs"
                    : "border border-slate-200/70 bg-white/60 hover:border-slate-300/90 hover:bg-white"
                )}
              >
                {/* Time Stack */}
                <div className="w-10 shrink-0">
                  <p className="text-[13px] font-semibold leading-tight text-slate-900">
                    {timeText}
                  </p>
                  <p className="text-[10px] font-medium uppercase text-slate-400">
                    {periodText}
                  </p>
                </div>

                {/* Vertical Accent Bar */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-8 w-[3px] shrink-0 rounded-full",
                    getStatusAccentBarColor(appt.status)
                  )}
                />

                {/* Avatar */}
                <Avatar
                  initials={initials}
                  variant={avatarVariant}
                  size="sm"
                  className="h-9 w-9"
                />

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-slate-900">
                    {patientName}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">
                    {reason}
                  </p>
                </div>

                {/* Appointment Details Trigger */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedAppointmentId(apptId);
                    onSelectAppointment?.(appt);
                  }}
                  aria-label={`View appointment details for ${patientName}`}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/65 text-slate-500 transition-colors hover:bg-white hover:text-[#0F6B54] cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
