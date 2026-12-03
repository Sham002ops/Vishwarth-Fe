"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  addMinutes,
  differenceInMinutes,
  format,
  isValid,
  parseISO,
} from "date-fns";
import { AlertCircle, CalendarPlus, Loader2, Pencil } from "lucide-react";
import { z } from "zod";
import {
  cn,
  extractFhirError,
  formatPatientName,
  formatPractitionerName,
} from "@/app/lib/utils";
import type {
  Appointment,
  AppointmentParticipant,
  AppointmentStatus,
  Bundle,
  Patient,
  Practitioner,
} from "@/app/types/fhir";
import { Modal } from "@/components/ui/modal";

const APPOINTMENT_STATUS_OPTIONS: Array<{
  value: AppointmentStatus;
  label: string;
}> = [
  { value: "booked", label: "Booked" },
  { value: "pending", label: "Pending" },
  { value: "proposed", label: "Proposed" },
  { value: "arrived", label: "Arrived" },
  { value: "checked-in", label: "Checked In" },
  { value: "fulfilled", label: "Completed (Fulfilled)" },
  { value: "cancelled", label: "Cancelled" },
  { value: "noshow", label: "No-Show" },
  { value: "waitlist", label: "Waitlist" },
];

const DURATION_OPTIONS = ["15", "30", "45", "60"] as const;

const appointmentFormSchema = z.object({
  patientId: z.string().trim().min(1, "Please select a patient."),
  description: z
    .string()
    .trim()
    .min(1, "Reason / description is required."),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format."),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Start time must be in HH:mm format."),
  duration: z.enum(["15", "30", "45", "60"], {
    message: "Please select a duration.",
  }),
  status: z.enum([
    "booked",
    "pending",
    "proposed",
    "arrived",
    "checked-in",
    "fulfilled",
    "cancelled",
    "noshow",
    "waitlist",
  ]),
});

type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

interface AppointmentFormModalProps {
  open: boolean;
  onClose: () => void;
  activePractitioner: Practitioner | null;
  appointment?: Appointment | null;
  onSuccess: () => void;
}

const emptySubscribe = () => () => {};

function getInitialValues(
  appointment?: Appointment | null,
  defaultDate = ""
): AppointmentFormValues {
  const patientRef = appointment?.participant?.find((p) =>
    p.actor?.reference?.startsWith("Patient/")
  )?.actor?.reference;
  const patientId = patientRef ? patientRef.slice("Patient/".length) : "";

  const parsedStart = appointment?.start ? parseISO(appointment.start) : null;
  const parsedEnd = appointment?.end ? parseISO(appointment.end) : null;
  const hasStart = Boolean(parsedStart && isValid(parsedStart));
  const hasEnd = Boolean(parsedEnd && isValid(parsedEnd));

  const date = hasStart
    ? format(parsedStart!, "yyyy-MM-dd")
    : defaultDate;
  const startTime = hasStart ? format(parsedStart!, "HH:mm") : "09:00";

  const computedDuration =
    appointment?.minutesDuration ??
    (hasStart && hasEnd
      ? differenceInMinutes(parsedEnd!, parsedStart!)
      : 30);
  const durationStr = DURATION_OPTIONS.includes(
    String(computedDuration) as (typeof DURATION_OPTIONS)[number]
  )
    ? (String(computedDuration) as (typeof DURATION_OPTIONS)[number])
    : "30";

  const statusValue: AppointmentFormValues["status"] =
    APPOINTMENT_STATUS_OPTIONS.some((s) => s.value === appointment?.status)
      ? (appointment!.status as AppointmentFormValues["status"])
      : "booked";

  return {
    patientId,
    description: appointment?.description ?? "",
    date,
    startTime,
    duration: durationStr,
    status: statusValue,
  };
}

const baseInputClasses =
  "w-full h-10 px-3.5 rounded-xl bg-white/75 border border-[#D8E7E1] text-[13px] text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:outline-none focus:bg-white focus:border-[#0F6B54] focus:ring-2 focus:ring-[#0F6B54]/15 disabled:opacity-60";

const invalidInputClasses =
  "border-rose-300 focus:border-rose-500 focus:ring-rose-500/15";

export function AppointmentFormModal({
  open,
  onClose,
  activePractitioner,
  appointment,
  onSuccess,
}: AppointmentFormModalProps) {
  const isEditing = Boolean(appointment?.id);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [patientsLoading, setPatientsLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const todayIso = useSyncExternalStore(
    emptySubscribe,
    () => format(new Date(), "yyyy-MM-dd"),
    () => ""
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AppointmentFormValues>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: getInitialValues(appointment, todayIso),
  });

  useEffect(() => {
    if (!open) return;
    reset(getInitialValues(appointment, todayIso));
  }, [open, appointment, todayIso, reset]);

  function handleClose() {
    setApiError(null);
    onClose();
  }

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();

    async function loadPatients() {
      setPatientsLoading(true);
      try {
        const res = await fetch("/api/fhir/Patient?_count=100", {
          method: "GET",
          headers: { Accept: "application/fhir+json" },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const bundle = (await res.json()) as Bundle<Patient>;
        const list = (Array.isArray(bundle.entry) ? bundle.entry : [])
          .map((e) => e.resource)
          .filter(
            (r): r is Patient => Boolean(r) && r?.resourceType === "Patient"
          );
        setPatients(list);
      } catch {
        // Ignore abort / silent failure; user sees empty list or retry
      } finally {
        if (!controller.signal.aborted) {
          setPatientsLoading(false);
        }
      }
    }

    void loadPatients();
    return () => controller.abort();
  }, [open]);

  async function onSubmit(values: AppointmentFormValues) {
    setApiError(null);

    if (!activePractitioner?.id) {
      setApiError("No active practitioner is selected.");
      return;
    }

    const selectedPatient = patients.find((p) => p.id === values.patientId);
    const patientDisplay = selectedPatient
      ? formatPatientName(selectedPatient)
      : appointment?.participant?.find(
          (p) => p.actor?.reference === `Patient/${values.patientId}`
        )?.actor?.display ?? "Patient";

    const practitionerDisplay = formatPractitionerName(activePractitioner);

    const startDate = new Date(`${values.date}T${values.startTime}:00`);
    if (Number.isNaN(startDate.getTime())) {
      setApiError("Invalid appointment date or start time.");
      return;
    }

    const durationMinutes = Number(values.duration);
    const endDate = addMinutes(startDate, durationMinutes);
    const startIso = startDate.toISOString();
    const endIso = endDate.toISOString();

    const otherParticipants =
      appointment?.participant?.filter(
        (p) =>
          !p.actor?.reference?.startsWith("Patient/") &&
          !p.actor?.reference?.startsWith("Practitioner/")
      ) ?? [];

    const existingPracParticipant = appointment?.participant?.find((p) =>
      p.actor?.reference?.startsWith("Practitioner/")
    );

    const participants: AppointmentParticipant[] = [
      {
        actor: {
          reference: `Patient/${values.patientId}`,
          display: patientDisplay,
        },
        required: "required",
        status: "accepted",
      },
      {
        actor: {
          reference: `Practitioner/${activePractitioner.id}`,
          display: practitionerDisplay,
        },
        required: "required",
        status: existingPracParticipant?.status ?? "accepted",
      },
      ...otherParticipants,
    ];

    const payload: Appointment =
      isEditing && appointment
        ? {
            ...appointment,
            resourceType: "Appointment",
            status: values.status,
            description: values.description.trim(),
            start: startIso,
            end: endIso,
            minutesDuration: durationMinutes,
            participant: participants,
          }
        : {
            resourceType: "Appointment",
            status: values.status,
            description: values.description.trim(),
            start: startIso,
            end: endIso,
            minutesDuration: durationMinutes,
            participant: participants,
          };

    const endpoint =
      isEditing && appointment?.id
        ? `/api/fhir/Appointment/${encodeURIComponent(appointment.id)}`
        : "/api/fhir/Appointment";
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/fhir+json",
          Accept: "application/fhir+json",
        },
        body: JSON.stringify(payload),
      });

      const responseText = await response.text();
      let responseBody: unknown = null;
      if (responseText) {
        try {
          responseBody = JSON.parse(responseText) as unknown;
        } catch {
          responseBody = responseText;
        }
      }

      if (!response.ok) {
        setApiError(
          extractFhirError(responseBody, response.status, response.statusText)
        );
        return;
      }

      onSuccess();
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Network error while saving appointment."
      );
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEditing ? "Edit Appointment" : "New Appointment"}
      description={
        isEditing
          ? "Update appointment details while preserving FHIR fields."
          : "Schedule a new HL7 FHIR R4 Appointment."
      }
      icon={
        isEditing ? (
          <Pencil className="h-[18px] w-[18px]" />
        ) : (
          <CalendarPlus className="h-[18px] w-[18px]" />
        )
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="grid grid-cols-1 gap-4 px-6 py-5 sm:grid-cols-2">
          {/* Patient Select */}
          <div className="sm:col-span-2">
            <label
              htmlFor="patientId"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Patient <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <select
              id="patientId"
              data-guide="appt-patient-select"
              disabled={isSubmitting || patientsLoading}
              {...register("patientId")}
              className={cn(
                baseInputClasses,
                "[color-scheme:light]",
                errors.patientId && invalidInputClasses
              )}
            >
              <option value="">
                {patientsLoading ? "Loading patients..." : "Select a patient"}
              </option>
              {patients.map((p) => {
                if (!p.id) return null;
                return (
                  <option key={p.id} value={p.id}>
                    {formatPatientName(p)}
                  </option>
                );
              })}
            </select>
            {errors.patientId ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.patientId.message}
              </p>
            ) : null}
          </div>

          {/* Reason / Description */}
          <div className="sm:col-span-2">
            <label
              htmlFor="description"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Reason / Description{" "}
              <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <input
              id="description"
              type="text"
              data-guide="appt-reason-input"
              placeholder="e.g. Hypertension Follow-up"
              disabled={isSubmitting}
              {...register("description")}
              className={cn(
                baseInputClasses,
                errors.description && invalidInputClasses
              )}
            />
            {errors.description ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.description.message}
              </p>
            ) : null}
          </div>

          {/* Date */}
          <div>
            <label
              htmlFor="date"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Date <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <input
              id="date"
              type="date"
              data-guide="appt-date-input"
              disabled={isSubmitting}
              {...register("date")}
              className={cn(
                baseInputClasses,
                "[color-scheme:light]",
                errors.date && invalidInputClasses
              )}
            />
            {errors.date ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.date.message}
              </p>
            ) : null}
          </div>

          {/* Start Time */}
          <div>
            <label
              htmlFor="startTime"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Start Time <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <input
              id="startTime"
              type="time"
              disabled={isSubmitting}
              {...register("startTime")}
              className={cn(
                baseInputClasses,
                "[color-scheme:light]",
                errors.startTime && invalidInputClasses
              )}
            />
            {errors.startTime ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.startTime.message}
              </p>
            ) : null}
          </div>

          {/* Duration */}
          <div>
            <label
              htmlFor="duration"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Duration <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <select
              id="duration"
              disabled={isSubmitting}
              {...register("duration")}
              className={cn(
                baseInputClasses,
                "[color-scheme:light]",
                errors.duration && invalidInputClasses
              )}
            >
              {DURATION_OPTIONS.map((mins) => (
                <option key={mins} value={mins}>
                  {mins} minutes
                </option>
              ))}
            </select>
            {errors.duration ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.duration.message}
              </p>
            ) : null}
          </div>

          {/* Status */}
          <div>
            <label
              htmlFor="status"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Status <span className="ml-0.5 text-rose-500">*</span>
            </label>
            <select
              id="status"
              disabled={isSubmitting}
              {...register("status")}
              className={cn(
                baseInputClasses,
                "[color-scheme:light]",
                errors.status && invalidInputClasses
              )}
            >
              {APPOINTMENT_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            {errors.status ? (
              <p className="mt-1 text-[11px] font-medium text-rose-600">
                {errors.status.message}
              </p>
            ) : null}
          </div>
        </div>

        {apiError ? (
          <div
            role="alert"
            className="mx-6 mb-4 flex items-start gap-2 rounded-xl border border-rose-200/80 bg-rose-50/90 px-3.5 py-2.5 text-xs text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{apiError}</span>
          </div>
        ) : null}

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EFEA]/80 bg-[#F4F9F7]/65 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="h-10 rounded-full border border-slate-200/90 bg-white/80 px-5 text-xs font-semibold text-slate-700 transition hover:bg-white disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            data-guide="appt-submit-btn"
            disabled={isSubmitting}
            className="flex h-10 items-center gap-2 rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(15,107,84,0.22)] transition hover:bg-[#0B5341] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isEditing ? "Saving..." : "Scheduling..."}
              </>
            ) : isEditing ? (
              "Save Changes"
            ) : (
              "Schedule Appointment"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
