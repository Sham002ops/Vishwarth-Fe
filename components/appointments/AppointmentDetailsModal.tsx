"use client";

import Link from "next/link";
import { differenceInMinutes, format, isValid, parseISO } from "date-fns";
import {
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  Lock,
  Pencil,
  UserRound,
} from "lucide-react";
import { getPatientInitials, isPastAppointment } from "@/app/lib/utils";
import type { Appointment } from "@/app/types/fhir";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/modal";

interface AppointmentDetailsModalProps {
  appointment: Appointment | null;
  onClose: () => void;
  onEdit?: (appointment: Appointment) => void;
}

function getStatusBadge(status: string): { color: BadgeColor; label: string } {
  switch (status) {
    case "booked":
      return { color: "emerald", label: "Booked" };
    case "checked-in":
    case "arrived":
      return {
        color: "blue",
        label: status === "checked-in" ? "Checked In" : "Arrived",
      };
    case "pending":
    case "proposed":
    case "waitlist":
      return {
        color: "amber",
        label: status.charAt(0).toUpperCase() + status.slice(1),
      };
    case "fulfilled":
      return { color: "emerald", label: "Completed" };
    case "cancelled":
    case "noshow":
      return {
        color: "red",
        label: status === "noshow" ? "No-Show" : "Cancelled",
      };
    default:
      return { color: "neutral", label: status };
  }
}

export function AppointmentDetailsModal({
  appointment,
  onClose,
  onEdit,
}: AppointmentDetailsModalProps) {
  if (!appointment) return null;

  const patientActor = appointment.participant?.find((p) =>
    p.actor?.reference?.startsWith("Patient/")
  )?.actor;
  const practitionerActor = appointment.participant?.find((p) =>
    p.actor?.reference?.startsWith("Practitioner/")
  )?.actor;

  const patientId = patientActor?.reference?.startsWith("Patient/")
    ? patientActor.reference.slice("Patient/".length)
    : null;
  const patientName = patientActor?.display?.trim() || "Unknown Patient";
  const practitionerName =
    practitionerActor?.display?.trim() || "Assigned Practitioner";

  const parsedStart = appointment.start ? parseISO(appointment.start) : null;
  const parsedEnd = appointment.end ? parseISO(appointment.end) : null;
  const hasStart = Boolean(parsedStart && isValid(parsedStart));
  const hasEnd = Boolean(parsedEnd && isValid(parsedEnd));

  const dateStr = hasStart
    ? format(parsedStart!, "EEEE, MMM d, yyyy")
    : "Unscheduled";
  const timeStr =
    hasStart && hasEnd
      ? `${format(parsedStart!, "hh:mm a")} – ${format(parsedEnd!, "hh:mm a")}`
      : hasStart
        ? format(parsedStart!, "hh:mm a")
        : "—";

  const durationMin =
    appointment.minutesDuration ??
    (hasStart && hasEnd
      ? Math.max(1, differenceInMinutes(parsedEnd!, parsedStart!))
      : null);

  const badge = getStatusBadge(appointment.status);
  const readOnly = isPastAppointment(appointment);

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title="Appointment Details"
      description={dateStr}
      icon={<Calendar className="h-[18px] w-[18px]" />}
    >
      <div className="space-y-4 px-6 py-5">
        {/* Patient Row */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5EFEA]/80 bg-[#F4F9F7]/70 p-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar
              initials={getPatientInitials(patientName)}
              variant="emerald"
              size="md"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {patientName}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge color={badge.color}>{badge.label}</Badge>
                {readOnly ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    <Lock className="h-3 w-3" />
                    Past appointment · Read-only
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {patientId ? (
            <Link
              href={`/patients/${encodeURIComponent(patientId)}`}
              onClick={onClose}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-3 text-xs font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white"
            >
              View Patient Chart
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>

        {/* Metadata Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E5EFEA]/80 bg-white/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              Time &amp; Duration
            </p>
            <p className="mt-1 text-xs font-semibold text-slate-900">
              {timeStr}
              {durationMin ? ` (${durationMin} min)` : ""}
            </p>
          </div>

          <div className="rounded-xl border border-[#E5EFEA]/80 bg-white/70 p-3">
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <UserRound className="h-3.5 w-3.5 text-slate-400" />
              Practitioner
            </p>
            <p className="mt-1 truncate text-xs font-semibold text-slate-900">
              {practitionerName}
            </p>
          </div>
        </div>

        {/* Reason / Description */}
        <div className="rounded-xl border border-[#E5EFEA]/80 bg-white/70 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Reason / Description
          </p>
          <p className="mt-1 text-xs font-medium text-slate-800">
            {appointment.description?.trim() || "Clinical Consultation"}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EFEA]/80 bg-[#F4F9F7]/65 px-6 py-4">
        <button
          type="button"
          onClick={onClose}
          className="h-10 rounded-full border border-slate-200/90 bg-white/80 px-5 text-xs font-semibold text-slate-700 transition hover:bg-white cursor-pointer"
        >
          Close
        </button>

        {!readOnly && onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(appointment)}
            className="flex h-10 items-center gap-1.5 rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(15,107,84,0.22)] transition hover:bg-[#0B5341] cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Appointment
          </button>
        ) : null}
      </div>
    </Modal>
  );
}
