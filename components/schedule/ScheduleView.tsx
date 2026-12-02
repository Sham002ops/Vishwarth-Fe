"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { startOfDay } from "date-fns";
import { extractFhirError } from "@/app/lib/utils";
import type { Appointment, Bundle } from "@/app/types/fhir";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import { AppointmentFormModal } from "@/components/appointments/AppointmentFormModal";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { ScheduleCalendarGrid } from "@/components/schedule/ScheduleCalendarGrid";
import { ScheduleMiniCalendar } from "@/components/schedule/ScheduleMiniCalendar";
import { Alert } from "@/components/ui/alert";

const emptySubscribe = () => () => {};

export function ScheduleView() {
  const { activePractitioner, loading: practitionerLoading } =
    usePractitioner();

  const clientTodayMs = useSyncExternalStore(
    emptySubscribe,
    () => startOfDay(new Date()).getTime(),
    () => 0
  );
  const clientMinutesOfDay = useSyncExternalStore(
    emptySubscribe,
    () => {
      const now = new Date();
      return now.getHours() * 60 + now.getMinutes();
    },
    () => -1
  );

  const today = useMemo(
    () => (clientTodayMs > 0 ? new Date(clientTodayMs) : null),
    [clientTodayMs]
  );

  const [customDate, setCustomDate] = useState<Date | null>(null);
  const [viewMode, setViewMode] = useState<"daily" | "weekly">("weekly");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
          : "Failed to load schedule appointments."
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

  const selectedDate = customDate ?? today;

  if (!selectedDate) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="h-72 animate-pulse rounded-2xl bg-white/50" />
        <div className="h-[520px] animate-pulse rounded-2xl bg-white/50" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Clinical Schedule
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Interactive daily and weekly calendar synced with HL7 FHIR R4.
        </p>
      </div>

      {error ? (
        <Alert
          title="Unable to load schedule"
          message={error}
          onRetry={() => {
            if (practitionerId) void fetchAppointments(practitionerId);
          }}
        />
      ) : null}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ScheduleMiniCalendar
          selectedDate={selectedDate}
          today={today}
          appointments={appointments}
          activePractitioner={activePractitioner}
          onSelectDate={setCustomDate}
        />

        <ScheduleCalendarGrid
          selectedDate={selectedDate}
          today={today}
          currentMinutesOfDay={
            clientMinutesOfDay >= 0 ? clientMinutesOfDay : null
          }
          viewMode={viewMode}
          appointments={appointments}
          isLoading={practitionerLoading || isLoading}
          onSelectDate={setCustomDate}
          onChangeViewMode={setViewMode}
          onNewAppointment={() => setIsCreateOpen(true)}
          onSelectAppointment={(appt) => setSelectedAppointment(appt)}
          onEditAppointment={(appt) => setEditingAppointment(appt)}
        />
      </div>

      <AppointmentDetailsModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onEdit={(appt) => {
          setSelectedAppointment(null);
          setEditingAppointment(appt);
        }}
      />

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
