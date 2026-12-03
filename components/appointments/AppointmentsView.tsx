"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { differenceInMinutes, format, isSameDay, isValid, parseISO } from "date-fns";
import {
  CalendarCheck,
  CalendarPlus,
  CalendarX,
  Check,
  Clock,
  Layers,
  Loader2,
  Pencil,
  X,
} from "lucide-react";
import {
  cn,
  extractFhirError,
  formatPractitionerName,
  getPatientInitials,
  isPastAppointment,
} from "@/app/lib/utils";
import type {
  Appointment,
  AppointmentStatus,
  Bundle,
} from "@/app/types/fhir";
import { AppointmentDateStrip } from "@/components/appointments/AppointmentDateStrip";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import {
  AppointmentFilterTabs,
  type AppointmentTabCounts,
  type AppointmentTabKey,
} from "@/components/appointments/AppointmentFilterTabs";
import { AppointmentFormModal } from "@/components/appointments/AppointmentFormModal";
import { AppointmentListTable } from "@/components/appointments/AppointmentListTable";
import { AppointmentStatsStrip } from "@/components/appointments/AppointmentStatsStrip";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";

const VALID_TABS = new Set<AppointmentTabKey>([
  "all",
  "upcoming",
  "requests",
  "completed",
  "cancelled",
]);

const APPOINTMENTS_PER_PAGE = 8;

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

function formatTimeRange(appt: Appointment): {
  dateLabel: string;
  timeRange: string;
  durationMin: number | null;
} {
  const parsedStart = appt.start ? parseISO(appt.start) : null;
  const parsedEnd = appt.end ? parseISO(appt.end) : null;
  const hasStart = Boolean(parsedStart && isValid(parsedStart));
  const hasEnd = Boolean(parsedEnd && isValid(parsedEnd));

  const dateLabel = hasStart ? format(parsedStart!, "MMM d, yyyy") : "Unscheduled";
  const timeRange =
    hasStart && hasEnd
      ? `${format(parsedStart!, "hh:mm a")} – ${format(parsedEnd!, "hh:mm a")}`
      : hasStart
        ? format(parsedStart!, "hh:mm a")
        : "—";

  const durationMin =
    appt.minutesDuration ??
    (hasStart && hasEnd
      ? Math.max(1, differenceInMinutes(parsedEnd!, parsedStart!))
      : null);

  return { dateLabel, timeRange, durationMin };
}

function matchesTab(status: string, tab: AppointmentTabKey): boolean {
  switch (tab) {
    case "upcoming":
      return ["booked", "arrived", "checked-in"].includes(status);
    case "requests":
      return ["pending", "proposed", "waitlist"].includes(status);
    case "completed":
      return status === "fulfilled";
    case "cancelled":
      return ["cancelled", "noshow", "entered-in-error"].includes(status);
    case "all":
    default:
      return true;
  }
}

export function AppointmentsView() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab") as AppointmentTabKey | null;
  const resolvedInitialTab: AppointmentTabKey =
    initialTabParam && VALID_TABS.has(initialTabParam)
      ? initialTabParam
      : "all";

  const { activePractitioner, loading: practitionerLoading } =
    usePractitioner();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] =
    useState<AppointmentTabKey>(resolvedInitialTab);
  const [currentPage, setCurrentPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);

  const practitionerId = activePractitioner?.id;

  const fetchAppointments = useCallback(async (id: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/fhir/Appointment?actor=Practitioner/${encodeURIComponent(id)}&_count=100`,
        {
          method: "GET",
          headers: { Accept: "application/fhir+json" },
        }
      );

      const text = await response.text();
      let payload: unknown = null;
      if (text) {
        try {
          payload = JSON.parse(text) as unknown;
        } catch {
          payload = text;
        }
      }

      if (!response.ok) {
        setError(extractFhirError(payload, response.status, response.statusText));
        setAppointments([]);
        return;
      }

      const bundle = payload as Bundle<Appointment> | null;
      const list = (Array.isArray(bundle?.entry) ? bundle.entry : [])
        .map((e) => e.resource)
        .filter(
          (r): r is Appointment =>
            Boolean(r) && r?.resourceType === "Appointment"
        );

      setAppointments(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load appointments from FHIR server."
      );
      setAppointments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!practitionerId) return;
    const timer = setTimeout(() => {
      void fetchAppointments(practitionerId);
    }, 0);
    return () => clearTimeout(timer);
  }, [practitionerId, fetchAppointments]);

  const filteredBase = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return appointments.filter((appt) => {
      if (selectedDate) {
        if (!appt.start) return false;
        const parsed = parseISO(appt.start);
        if (!isValid(parsed) || !isSameDay(parsed, selectedDate)) {
          return false;
        }
      }

      if (!q) return true;
      const { patientName } = extractPatientInfo(appt);
      const desc = appt.description?.toLowerCase() ?? "";
      return patientName.toLowerCase().includes(q) || desc.includes(q);
    });
  }, [appointments, selectedDate, searchQuery]);

  const upcomingAppointments = useMemo(
    () =>
      filteredBase
        .filter((a) => ["booked", "arrived", "checked-in"].includes(a.status))
        .sort((a, b) => {
          const msA = a.start ? new Date(a.start).getTime() : 0;
          const msB = b.start ? new Date(b.start).getTime() : 0;
          return msA - msB;
        }),
    [filteredBase]
  );

  const requestAppointments = useMemo(
    () =>
      filteredBase
        .filter((a) => ["pending", "proposed", "waitlist"].includes(a.status))
        .sort((a, b) => {
          const msA = a.start ? new Date(a.start).getTime() : 0;
          const msB = b.start ? new Date(b.start).getTime() : 0;
          return msA - msB;
        }),
    [filteredBase]
  );

  const tabCounts: AppointmentTabCounts = useMemo(() => {
    let upcoming = 0;
    let requests = 0;
    let completed = 0;
    let cancelled = 0;

    for (const appt of filteredBase) {
      if (matchesTab(appt.status, "upcoming")) upcoming += 1;
      else if (matchesTab(appt.status, "requests")) requests += 1;
      else if (matchesTab(appt.status, "completed")) completed += 1;
      else if (matchesTab(appt.status, "cancelled")) cancelled += 1;
    }

    return {
      all: filteredBase.length,
      upcoming,
      requests,
      completed,
      cancelled,
    };
  }, [filteredBase]);

  const allTabAppointments = useMemo(
    () =>
      filteredBase
        .filter((appt) => matchesTab(appt.status, activeTab))
        .sort((a, b) => {
          const msA = a.start ? new Date(a.start).getTime() : 0;
          const msB = b.start ? new Date(b.start).getTime() : 0;
          return msB - msA;
        }),
    [filteredBase, activeTab]
  );

  const paginatedAllAppointments = useMemo(() => {
    const startIdx = (currentPage - 1) * APPOINTMENTS_PER_PAGE;
    return allTabAppointments.slice(
      startIdx,
      startIdx + APPOINTMENTS_PER_PAGE
    );
  }, [allTabAppointments, currentPage]);

  async function handleQuickStatusChange(
    appointment: Appointment,
    nextStatus: AppointmentStatus,
    practitionerParticipantStatus?: "accepted" | "declined"
  ) {
    if (!appointment.id || !practitionerId) return;

    setUpdatingId(appointment.id);
    setActionError(null);

    const updatedParticipants = appointment.participant?.map((p) => {
      if (
        practitionerParticipantStatus &&
        p.actor?.reference?.startsWith("Practitioner/")
      ) {
        return { ...p, status: practitionerParticipantStatus };
      }
      return p;
    });

    const payload: Appointment = {
      ...appointment,
      status: nextStatus,
      participant: updatedParticipants,
    };

    try {
      const response = await fetch(
        `/api/fhir/Appointment/${encodeURIComponent(appointment.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/fhir+json",
            Accept: "application/fhir+json",
          },
          body: JSON.stringify(payload),
        }
      );

      const text = await response.text();
      let body: unknown = null;
      if (text) {
        try {
          body = JSON.parse(text) as unknown;
        } catch {
          body = text;
        }
      }

      if (!response.ok) {
        setActionError(
          extractFhirError(body, response.status, response.statusText)
        );
        return;
      }

      await fetchAppointments(practitionerId);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Failed to update appointment status."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  const practitionerName = activePractitioner
    ? formatPractitionerName(activePractitioner)
    : "Practitioner";
  const busy = practitionerLoading || isLoading;
  const hasActiveFilter =
    Boolean(searchQuery.trim()) ||
    selectedDate !== null ||
    activeTab !== "all";

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Appointments
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {practitionerName} · {appointments.length.toLocaleString()}{" "}
            {appointments.length === 1 ? "appointment" : "appointments"}
          </p>
        </div>

        <div className="flex flex-1 items-center justify-end gap-2.5 sm:max-w-lg">
          <SearchInput
            value={searchQuery}
            onChange={(val) => {
              setSearchQuery(val);
              setCurrentPage(1);
            }}
            placeholder="Search by patient or reason..."
            ariaLabel="Search appointments"
            className="flex-1"
            enableShortcut={false}
          />
          <button
            type="button"
            data-guide="btn-new-appointment"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(15,107,84,0.22)] transition-colors hover:bg-[#0B5341] cursor-pointer"
          >
            <CalendarPlus className="h-[15px] w-[15px]" />+ New Appointment
          </button>
        </div>
      </div>

      {actionError ? (
        <Alert title="Appointment update failed" message={actionError} />
      ) : null}

      {error ? (
        <Alert
          title="Unable to load appointments"
          message={error}
          onRetry={() => {
            if (practitionerId) void fetchAppointments(practitionerId);
          }}
        />
      ) : null}

      {/* 4 Compact Glass KPI Cards */}
      <AppointmentStatsStrip appointments={appointments} isLoading={busy} />

      {/* Top Row: Horizontal 14-Day Date Strip */}
      <AppointmentDateStrip
        appointments={appointments}
        selectedDate={selectedDate}
        onSelectDate={(date) => {
          setSelectedDate(date);
          setCurrentPage(1);
        }}
      />

      {/* Top 2-Column Compartments */}
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-12">
        {/* Left Compartment (7 cols): Upcoming Appointments */}
        <Card padding="none" className="overflow-hidden xl:col-span-7">
          <div className="flex items-center justify-between border-b border-emerald-200/70 bg-emerald-50/85 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 text-[#0F6B54]">
                <CalendarCheck className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Appointments
              </h2>
            </div>
            <span className="rounded-full bg-[#0F6B54] px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {upcomingAppointments.length}
            </span>
          </div>

          <div className="space-y-2.5 p-3.5">
            {busy ? (
              Array.from({ length: 3 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-20 animate-pulse rounded-2xl bg-white/60"
                />
              ))
            ) : upcomingAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/40 px-4 py-10 text-center">
                <CalendarX className="h-6 w-6 text-slate-400" />
                <p className="mt-2 text-xs font-medium text-slate-600">
                  No upcoming appointments{" "}
                  {selectedDate ? "for this date" : "found"}
                </p>
              </div>
            ) : (
              upcomingAppointments.map((appt, index) => {
                const { patientId, patientName } = extractPatientInfo(appt);
                const { dateLabel, timeRange, durationMin } =
                  formatTimeRange(appt);
                const isUpdating = Boolean(appt.id && updatingId === appt.id);
                const isCheckedIn =
                  appt.status === "checked-in" || appt.status === "arrived";
                const readOnly = isPastAppointment(appt);

                return (
                  <div
                    key={appt.id ?? `upcoming-${index}`}
                    onClick={() => setSelectedAppointment(appt)}
                    className={cn(
                      "flex flex-col justify-between gap-3 rounded-2xl border border-slate-300/85 border-l-4 bg-white/90 p-3.5 shadow-2xs transition hover:border-slate-400/80 hover:bg-white sm:flex-row sm:items-center cursor-pointer",
                      isCheckedIn ? "border-l-blue-500" : "border-l-emerald-500"
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <Avatar
                        initials={getPatientInitials(patientName)}
                        variant={isCheckedIn ? "blue" : "emerald"}
                        size="sm"
                        className="mt-0.5 h-9 w-9"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#0F6B54]">
                            {dateLabel} · {timeRange}
                          </span>
                          {durationMin ? (
                            <span className="text-[11px] font-medium text-slate-400">
                              {durationMin} min
                            </span>
                          ) : null}
                          <Badge color={isCheckedIn ? "blue" : "emerald"}>
                            {appt.status === "checked-in"
                              ? "Checked In"
                              : appt.status === "arrived"
                                ? "Arrived"
                                : "Booked"}
                          </Badge>
                        </div>

                        {patientId ? (
                          <Link
                            href={`/patients/${encodeURIComponent(patientId)}`}
                            onClick={(e) => e.stopPropagation()}
                            className="block truncate text-sm font-bold text-slate-900 hover:text-[#0F6B54] hover:underline"
                          >
                            {patientName}
                          </Link>
                        ) : (
                          <p className="truncate text-sm font-bold text-slate-900">
                            {patientName}
                          </p>
                        )}
                        <p className="truncate text-xs text-slate-500">
                          {appt.description?.trim() || "Clinical Consultation"}
                        </p>
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center justify-end gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isUpdating ? (
                        <span className="inline-flex items-center gap-1.5 px-2 text-xs text-slate-500">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F6B54]" />
                          Updating...
                        </span>
                      ) : (
                        <>
                          {appt.status === "booked" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void handleQuickStatusChange(appt, "checked-in")
                              }
                              className="h-7 rounded-full bg-sky-50 px-2.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-600 hover:text-white cursor-pointer"
                            >
                              Check In
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickStatusChange(appt, "fulfilled")
                            }
                            className="h-7 rounded-full bg-emerald-50 px-2.5 text-[11px] font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white cursor-pointer"
                          >
                            Complete
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickStatusChange(appt, "cancelled")
                            }
                            className="h-7 rounded-full bg-slate-100 px-2.5 text-[11px] font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                          {!readOnly ? (
                            <button
                              type="button"
                              onClick={() => setEditingAppointment(appt)}
                              aria-label={`Edit appointment for ${patientName}`}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-sky-200/90 bg-sky-50 text-sky-700 transition hover:bg-sky-600 hover:text-white cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Right Compartment (5 cols): Appointment Requests */}
        <Card
          padding="none"
          data-guide="appointment-requests-panel"
          className="overflow-hidden xl:col-span-5"
        >
          <div className="flex items-center justify-between border-b border-amber-200/70 bg-amber-50/85 px-5 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 text-amber-600">
                <Clock className="h-4 w-4" />
              </span>
              <h2 className="text-sm font-semibold text-slate-900">
                Appointment Requests
              </h2>
            </div>
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              {requestAppointments.length}
            </span>
          </div>

          <div className="space-y-2.5 p-3.5">
            {busy ? (
              Array.from({ length: 2 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-24 animate-pulse rounded-2xl bg-white/60"
                />
              ))
            ) : requestAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white/40 px-4 py-10 text-center">
                <Check className="h-6 w-6 text-emerald-500" />
                <p className="mt-2 text-xs font-medium text-slate-600">
                  No pending appointment requests
                </p>
              </div>
            ) : (
              requestAppointments.map((appt, index) => {
                const { patientId, patientName } = extractPatientInfo(appt);
                const { dateLabel, timeRange } = formatTimeRange(appt);
                const isUpdating = Boolean(appt.id && updatingId === appt.id);

                return (
                  <div
                    key={appt.id ?? `request-${index}`}
                    onClick={() => setSelectedAppointment(appt)}
                    className="space-y-3 rounded-2xl border border-slate-300/85 border-l-4 border-l-amber-400 bg-white/90 p-3.5 shadow-2xs transition hover:border-slate-400/80 hover:bg-white cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          initials={getPatientInitials(patientName)}
                          variant="amber"
                          size="sm"
                          className="h-9 w-9"
                        />
                        <div className="min-w-0">
                          {patientId ? (
                            <Link
                              href={`/patients/${encodeURIComponent(patientId)}`}
                              onClick={(e) => e.stopPropagation()}
                              className="block truncate text-sm font-bold text-slate-900 hover:text-[#0F6B54] hover:underline"
                            >
                              {patientName}
                            </Link>
                          ) : (
                            <p className="truncate text-sm font-bold text-slate-900">
                              {patientName}
                            </p>
                          )}
                          <p className="truncate text-xs text-slate-500">
                            {appt.description?.trim() || "Requested Visit"}
                          </p>
                        </div>
                      </div>

                      <Badge color="amber" className="shrink-0 capitalize">
                        {appt.status}
                      </Badge>
                    </div>

                    <p className="text-[11px] font-medium text-slate-600">
                      Requested: {dateLabel} · {timeRange}
                    </p>

                    <div
                      className="flex items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {isUpdating ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0F6B54]" />
                          Updating...
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            data-guide="btn-approve-request"
                            onClick={() =>
                              void handleQuickStatusChange(
                                appt,
                                "booked",
                                "accepted"
                              )
                            }
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0F6B54] text-xs font-semibold text-white shadow-xs transition hover:bg-[#0B5341] cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleQuickStatusChange(
                                appt,
                                "cancelled",
                                "declined"
                              )
                            }
                            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>

      {/* Bottom Full-Width Compartment: All Appointments */}
      <Card padding="none" className="overflow-hidden">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200/70 bg-slate-100/70 px-5 py-3.5 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 text-slate-700">
              <Layers className="h-4 w-4" />
            </span>
            <h2 className="text-sm font-semibold text-slate-900">
              All Appointments
            </h2>
            <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              {allTabAppointments.length}
            </span>
          </div>

          <AppointmentFilterTabs
            activeTab={activeTab}
            counts={tabCounts}
            onChange={(tab) => {
              setActiveTab(tab);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="space-y-3 p-3.5">
          <AppointmentListTable
            appointments={paginatedAllAppointments}
            isLoading={busy}
            error={error}
            updatingId={updatingId}
            hasActiveFilter={hasActiveFilter}
            onRetry={() => {
              if (practitionerId) void fetchAppointments(practitionerId);
            }}
            onClearFilters={() => {
              setSearchQuery("");
              setSelectedDate(null);
              setActiveTab("all");
              setCurrentPage(1);
            }}
            onQuickStatusChange={(appt, nextStatus, pracStatus) =>
              void handleQuickStatusChange(appt, nextStatus, pracStatus)
            }
            onEditAppointment={(appt) => setEditingAppointment(appt)}
            onViewAppointment={(appt) => setSelectedAppointment(appt)}
            onNewAppointment={() => setIsCreateOpen(true)}
          />

          <Pagination
            currentPage={currentPage}
            totalItems={allTabAppointments.length}
            pageSize={APPOINTMENTS_PER_PAGE}
            onPageChange={setCurrentPage}
          />
        </div>
      </Card>

      {/* Appointment Details Modal (Read-only for past appointments) */}
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onEdit={(appt) => {
          setSelectedAppointment(null);
          setEditingAppointment(appt);
        }}
      />

      {/* Create / Edit Appointment Modal */}
      <AppointmentFormModal
        open={isCreateOpen || Boolean(editingAppointment)}
        onClose={() => {
          setIsCreateOpen(false);
          setEditingAppointment(null);
        }}
        activePractitioner={activePractitioner}
        appointment={editingAppointment}
        onSuccess={() => {
          setIsCreateOpen(false);
          setEditingAppointment(null);
          if (practitionerId) {
            void fetchAppointments(practitionerId);
          }
        }}
      />
    </div>
  );
}
