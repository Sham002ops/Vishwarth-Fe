"use client";

import Link from "next/link";
import { differenceInMinutes, format, isValid, parseISO } from "date-fns";
import { CalendarX, Check, Eye, Loader2, Lock, Pencil, X } from "lucide-react";
import { cn, getPatientInitials, isPastAppointment } from "@/app/lib/utils";
import type { Appointment, AppointmentStatus } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Avatar, type AvatarVariant } from "@/components/ui/Avatar";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

interface AppointmentListTableProps {
  appointments: Appointment[];
  isLoading: boolean;
  error: string | null;
  updatingId: string | null;
  hasActiveFilter: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onQuickStatusChange: (
    appointment: Appointment,
    nextStatus: AppointmentStatus,
    practitionerParticipantStatus?: "accepted" | "declined"
  ) => void;
  onEditAppointment: (appointment: Appointment) => void;
  onViewAppointment?: (appointment: Appointment) => void;
  onNewAppointment: () => void;
}

const AVATAR_CYCLE: AvatarVariant[] = [
  "emerald",
  "blue",
  "indigo",
  "amber",
  "coral",
];

function extractPatientInfo(appt: Appointment): {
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

function getStatusBadgeProps(status: string): {
  color: BadgeColor;
  dotClass: string;
  label: string;
} {
  switch (status) {
    case "booked":
      return {
        color: "emerald",
        dotClass: "bg-[#0F6B54]",
        label: "Booked",
      };
    case "checked-in":
    case "arrived":
      return {
        color: "blue",
        dotClass: "bg-sky-600",
        label: status === "checked-in" ? "Checked In" : "Arrived",
      };
    case "pending":
    case "proposed":
    case "waitlist":
      return {
        color: "amber",
        dotClass: "bg-amber-500",
        label:
          status === "pending"
            ? "Pending"
            : status === "proposed"
              ? "Proposed"
              : "Waitlist",
      };
    case "fulfilled":
      return {
        color: "emerald",
        dotClass: "bg-teal-600",
        label: "Completed",
      };
    case "cancelled":
    case "noshow":
      return {
        color: "red",
        dotClass: "bg-rose-500",
        label: status === "noshow" ? "No-Show" : "Cancelled",
      };
    default:
      return {
        color: "neutral",
        dotClass: "bg-slate-400",
        label: status,
      };
  }
}

export function AppointmentListTable({
  appointments,
  isLoading,
  error,
  updatingId,
  hasActiveFilter,
  onRetry,
  onClearFilters,
  onQuickStatusChange,
  onEditAppointment,
  onViewAppointment,
  onNewAppointment,
}: AppointmentListTableProps) {
  return (
    <div className="rounded-3xl border border-slate-300/85 bg-white/45 p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] backdrop-blur-md sm:p-3">
      {/* Header Row */}
      <div className="hidden grid-cols-[1.8fr_1.5fr_1.5fr_0.9fr_1.6fr] items-center gap-3 px-4 py-2 text-[11px] font-medium text-slate-400 lg:grid">
        <span>Patient</span>
        <span>Date &amp; Time</span>
        <span>Reason / Description</span>
        <span>Status</span>
        <span className="text-right">Actions</span>
      </div>

      {/* Error State */}
      {error ? (
        <div className="rounded-2xl bg-white/80 p-4">
          <Alert
            title="Unable to load appointments"
            message={error}
            onRetry={onRetry}
          />
        </div>
      ) : null}

      {/* Loading Skeletons */}
      {!error && isLoading ? (
        <div className="space-y-1.5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 items-center gap-3 rounded-2xl bg-white/70 px-4 py-3 lg:grid-cols-[1.8fr_1.5fr_1.5fr_0.9fr_1.6fr]"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200/80" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200/80" />
                  <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="hidden h-3.5 w-28 animate-pulse rounded bg-slate-100 lg:block" />
              <div className="hidden h-3.5 w-32 animate-pulse rounded bg-slate-100 lg:block" />
              <div className="hidden h-5 w-16 animate-pulse rounded-full bg-slate-100 lg:block" />
              <div className="h-7 w-28 animate-pulse rounded-full bg-slate-100 lg:ml-auto" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty State */}
      {!error && !isLoading && appointments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white/75 px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E6F4F0] text-[#0F6B54]">
            <CalendarX className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            {hasActiveFilter
              ? "No matching appointments found"
              : "No appointments yet"}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {hasActiveFilter
              ? "Try switching tabs or clearing your search filter."
              : "Schedule a new appointment for the active practitioner."}
          </p>
          <div className="mt-4">
            {hasActiveFilter ? (
              <Button variant="outline" size="sm" onClick={onClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={onNewAppointment}>
                + New Appointment
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {/* Floating Frosted Rows */}
      {!error && !isLoading && appointments.length > 0 ? (
        <div className="space-y-1.5">
          {appointments.map((appt, index) => {
            const apptId = appt.id ?? `appt-${index}`;
            const { patientId, patientName } = extractPatientInfo(appt);
            const initials = getPatientInitials(patientName);
            const avatarVariant = AVATAR_CYCLE[index % AVATAR_CYCLE.length];

            const parsedStart = appt.start ? parseISO(appt.start) : null;
            const parsedEnd = appt.end ? parseISO(appt.end) : null;
            const hasValidStart = Boolean(parsedStart && isValid(parsedStart));
            const hasValidEnd = Boolean(parsedEnd && isValid(parsedEnd));

            const dateLabel = hasValidStart
              ? format(parsedStart!, "MMM d, yyyy")
              : "Unscheduled";
            const timeRange =
              hasValidStart && hasValidEnd
                ? `${format(parsedStart!, "hh:mm a")} – ${format(parsedEnd!, "hh:mm a")}`
                : hasValidStart
                  ? format(parsedStart!, "hh:mm a")
                  : "—";

            const durationMin =
              appt.minutesDuration ??
              (hasValidStart && hasValidEnd
                ? Math.max(1, differenceInMinutes(parsedEnd!, parsedStart!))
                : null);

            const statusBadge = getStatusBadgeProps(appt.status);
            const isUpdating = Boolean(appt.id && updatingId === appt.id);
            const isRequest = ["pending", "proposed", "waitlist"].includes(
              appt.status
            );
            const isActiveVisit = ["booked", "arrived", "checked-in"].includes(
              appt.status
            );
            const readOnly = isPastAppointment(appt);

            return (
              <div
                key={apptId}
                className="grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-300/85 bg-white/90 px-4 py-3 shadow-2xs transition hover:border-slate-400/80 hover:bg-white lg:grid-cols-[1.8fr_1.5fr_1.5fr_0.9fr_1.6fr]"
              >
                {/* 1. Patient */}
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar
                    initials={initials}
                    variant={avatarVariant}
                    size="sm"
                    className="h-9 w-9"
                  />
                  <div className="min-w-0">
                    {patientId ? (
                      <Link
                        href={`/patients/${encodeURIComponent(patientId)}`}
                        className="block truncate text-[13px] font-semibold text-slate-900 hover:text-[#0F6B54] hover:underline"
                      >
                        {patientName}
                      </Link>
                    ) : (
                      <span className="block truncate text-[13px] font-semibold text-slate-900">
                        {patientName}
                      </span>
                    )}
                    <p
                      className="truncate text-[11px] text-slate-400"
                      title={appt.id ? `Appointment ID: ${appt.id}` : undefined}
                    >
                      #{appt.id ? appt.id.slice(0, 8) : "—"}
                    </p>
                  </div>
                </div>

                {/* 2. Date & Time */}
                <div className="flex items-center justify-between lg:block">
                  <span className="text-[11px] font-medium text-slate-400 lg:hidden">
                    Date &amp; Time
                  </span>
                  <div className="text-right lg:text-left">
                    <p className="text-xs font-semibold text-slate-900">
                      {dateLabel}
                    </p>
                    <div className="mt-0.5 flex items-center justify-end gap-1.5 lg:justify-start">
                      <span className="text-[11px] text-slate-500">
                        {timeRange}
                      </span>
                      {durationMin ? (
                        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          {durationMin} min
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* 3. Reason / Description */}
                <div className="flex items-center justify-between lg:block">
                  <span className="text-[11px] font-medium text-slate-400 lg:hidden">
                    Reason
                  </span>
                  <p className="truncate text-xs text-slate-700">
                    {appt.description?.trim() || "Clinical Consultation"}
                  </p>
                </div>

                {/* 4. Status Pill */}
                <div className="flex items-center justify-between lg:block">
                  <span className="text-[11px] font-medium text-slate-400 lg:hidden">
                    Status
                  </span>
                  <Badge color={statusBadge.color} className="gap-1.5">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        statusBadge.dotClass
                      )}
                    />
                    {statusBadge.label}
                  </Badge>
                </div>

                {/* 5. Contextual Quick Actions */}
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {isUpdating ? (
                    <span className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-slate-500">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F6B54]" />
                      Updating...
                    </span>
                  ) : (
                    <>
                      {isRequest ? (
                        <>
                          <button
                            type="button"
                            disabled={!appt.id}
                            onClick={() =>
                              onQuickStatusChange(appt, "booked", "accepted")
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-full bg-emerald-50 px-2.5 text-[11px] font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={!appt.id}
                            onClick={() =>
                              onQuickStatusChange(appt, "cancelled", "declined")
                            }
                            className="inline-flex h-7 items-center gap-1 rounded-full bg-rose-50 px-2.5 text-[11px] font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                            Decline
                          </button>
                        </>
                      ) : null}

                      {isActiveVisit ? (
                        <>
                          {appt.status === "booked" ? (
                            <button
                              type="button"
                              disabled={!appt.id}
                              onClick={() =>
                                onQuickStatusChange(appt, "checked-in")
                              }
                              className="inline-flex h-7 items-center rounded-full bg-sky-50 px-2.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-600 hover:text-white disabled:opacity-40 cursor-pointer"
                            >
                              Check In
                            </button>
                          ) : null}
                          <button
                            type="button"
                            disabled={!appt.id}
                            onClick={() =>
                              onQuickStatusChange(appt, "fulfilled")
                            }
                            className="inline-flex h-7 items-center rounded-full bg-emerald-50 px-2.5 text-[11px] font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white disabled:opacity-40 cursor-pointer"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            disabled={!appt.id}
                            onClick={() =>
                              onQuickStatusChange(appt, "cancelled")
                            }
                            className="inline-flex h-7 items-center rounded-full bg-slate-100 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : null}

                      {onViewAppointment ? (
                        <button
                          type="button"
                          onClick={() => onViewAppointment(appt)}
                          title="View details"
                          aria-label={`View appointment for ${patientName}`}
                          className="inline-flex h-7 items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 text-[11px] font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white cursor-pointer"
                        >
                          <Eye className="h-3 w-3" />
                          View
                        </button>
                      ) : null}

                      {readOnly ? (
                        <span
                          title="Past appointment · Read-only"
                          className="inline-flex h-7 items-center gap-1 rounded-full bg-slate-100 px-2 text-[10px] font-medium text-slate-500"
                        >
                          <Lock className="h-2.5 w-2.5" />
                          Read-only
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!appt.id}
                          onClick={() => onEditAppointment(appt)}
                          title="Edit appointment"
                          aria-label={`Edit appointment for ${patientName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-sky-200/90 bg-sky-50 text-sky-700 transition hover:bg-sky-600 hover:text-white disabled:opacity-40 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
