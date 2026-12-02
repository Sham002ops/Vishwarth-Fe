"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  CalendarCheck,
  CalendarPlus,
  Pencil,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { getRecentlyViewedPatientIds } from "@/app/lib/recently-viewed";
import { extractFhirError, formatPractitionerName } from "@/app/lib/utils";
import type { Appointment, Bundle, Patient } from "@/app/types/fhir";
import { AppointmentDetailsModal } from "@/components/appointments/AppointmentDetailsModal";
import { AppointmentFormModal } from "@/components/appointments/AppointmentFormModal";
import { DashboardActionBar } from "@/components/dashboard/DashboardActionBar";
import { KpiStatCard } from "@/components/dashboard/KpiStatCard";
import { RecentPatientsCard } from "@/components/dashboard/RecentPatientsCard";
import { UpcomingAppointmentsCard } from "@/components/dashboard/UpcomingAppointmentsCard";
import { PatientForm } from "@/components/patients/patient-form";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { Modal } from "@/components/ui/modal";

const emptySubscribe = () => () => {};

function getGreetingByHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function PractitionerDashboard() {
  const { activePractitioner, loading: practitionerLoading } = usePractitioner();
  const greeting = useSyncExternalStore(
    emptySubscribe,
    () => getGreetingByHour(new Date().getHours()),
    () => "Welcome"
  );

  const [patients, setPatients] = useState<Patient[]>([]);
  const [recentPatients, setRecentPatients] = useState<Patient[]>([]);
  const [totalPatients, setTotalPatients] = useState(0);
  const [activePatients, setActivePatients] = useState(0);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(
    null
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchPatients = useCallback(async (query: string) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError(null);

    const trimmed = query.trim();
    const url = trimmed
      ? `/api/fhir/Patient?name=${encodeURIComponent(trimmed)}&_count=100`
      : "/api/fhir/Patient?_count=100";

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/fhir+json",
        },
        signal: controller.signal,
      });

      const responseText = await response.text();
      let payload: unknown = null;
      if (responseText) {
        try {
          payload = JSON.parse(responseText) as unknown;
        } catch {
          payload = responseText;
        }
      }

      if (!response.ok) {
        setError(extractFhirError(payload, response.status, response.statusText));
        setPatients([]);
        return;
      }

      const bundle = payload as Bundle<Patient> | null;
      const entries = Array.isArray(bundle?.entry) ? bundle.entry : [];
      const extracted = entries
        .map((entry) => entry.resource)
        .filter(
          (resource): resource is Patient =>
            Boolean(resource) && resource?.resourceType === "Patient"
        );

      setPatients(extracted);

      if (!trimmed) {
        const total =
          typeof bundle?.total === "number" ? bundle.total : extracted.length;
        const activeCount = extracted.filter((p) => p.active !== false).length;
        setTotalPatients(total);
        setActivePatients(activeCount);

        const recentIds = getRecentlyViewedPatientIds();
        if (recentIds.length === 0) {
          setRecentPatients([]);
        } else {
          const byId = new Map(
            extracted.filter((p) => p.id).map((p) => [p.id!, p])
          );
          const missingIds = recentIds.filter((id) => !byId.has(id));

          if (missingIds.length > 0) {
            try {
              const missingRes = await fetch(
                `/api/fhir/Patient?_id=${encodeURIComponent(missingIds.join(","))}`,
                {
                  method: "GET",
                  headers: { Accept: "application/fhir+json" },
                  signal: controller.signal,
                }
              );
              if (missingRes.ok) {
                const missingBundle =
                  (await missingRes.json()) as Bundle<Patient>;
                for (const entry of missingBundle.entry ?? []) {
                  if (
                    entry.resource?.resourceType === "Patient" &&
                    entry.resource.id
                  ) {
                    byId.set(entry.resource.id, entry.resource);
                  }
                }
              }
            } catch {
              // Ignore secondary fetch failures for missing recent IDs
            }
          }

          const orderedRecent = recentIds
            .map((id) => byId.get(id))
            .filter((p): p is Patient => Boolean(p));
          setRecentPatients(orderedRecent);
        }
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load patients from FHIR server."
      );
      setPatients([]);
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  const practitionerId = activePractitioner?.id;

  const fetchAppointments = useCallback(async (id: string) => {
    setAppointmentsLoading(true);
    setAppointmentsError(null);

    try {
      const response = await fetch(
        `/api/fhir/Appointment?actor=Practitioner/${encodeURIComponent(id)}&_count=100`,
        {
          method: "GET",
          headers: {
            Accept: "application/fhir+json",
          },
        }
      );

      const responseText = await response.text();
      let payload: unknown = null;
      if (responseText) {
        try {
          payload = JSON.parse(responseText) as unknown;
        } catch {
          payload = responseText;
        }
      }

      if (!response.ok) {
        setAppointmentsError(
          extractFhirError(payload, response.status, response.statusText)
        );
        setAppointments([]);
        return;
      }

      const bundle = payload as Bundle<Appointment> | null;
      const entries = Array.isArray(bundle?.entry) ? bundle.entry : [];
      const extracted = entries
        .map((entry) => entry.resource)
        .filter(
          (resource): resource is Appointment =>
            Boolean(resource) && resource?.resourceType === "Appointment"
        );

      setAppointments(extracted);
    } catch (err) {
      setAppointmentsError(
        err instanceof Error
          ? err.message
          : "Failed to load appointments from FHIR server."
      );
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPatients(searchQuery);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [searchQuery, fetchPatients]);

  useEffect(() => {
    if (!practitionerId) return;
    const timer = setTimeout(() => {
      void fetchAppointments(practitionerId);
    }, 0);
    return () => clearTimeout(timer);
  }, [practitionerId, fetchAppointments]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  function handleRetryPatients() {
    void fetchPatients(searchQuery);
  }

  function handleRetryAppointments() {
    if (practitionerId) {
      void fetchAppointments(practitionerId);
    }
  }

  function handlePatientSaved() {
    setIsRegisterOpen(false);
    setEditingPatient(null);
    void fetchPatients(searchQuery);
  }

  const inactivePatients = Math.max(0, totalPatients - activePatients);

  const appointmentMetrics = useMemo(() => {
    let completed = 0;
    let upcoming = 0;
    let pending = 0;
    let reviewed = 0;

    for (const appt of appointments) {
      if (appt.status === "fulfilled") {
        completed += 1;
      }
      if (["booked", "arrived", "checked-in"].includes(appt.status)) {
        upcoming += 1;
      }
      if (["pending", "proposed", "waitlist"].includes(appt.status)) {
        pending += 1;
      }
      if (
        ["booked", "fulfilled", "cancelled", "noshow"].includes(appt.status)
      ) {
        reviewed += 1;
      }
    }

    const totalScheduled = completed + upcoming;

    return {
      totalScheduled,
      completed,
      upcoming,
      pending,
      reviewed,
    };
  }, [appointments]);

  const isApptBusy = practitionerLoading || appointmentsLoading;
  const practitionerName = activePractitioner
    ? formatPractitionerName(activePractitioner)
    : "Practitioner";

  return (
    <>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column */}
        <div className="flex min-w-0 flex-col gap-3.5">
          {/* Dashboard-Only Greeting */}
          <div>
            <h1 className="flex flex-wrap items-center gap-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              <span>{greeting},</span>
              {practitionerLoading && !activePractitioner ? (
                <span className="inline-block h-6 w-40 animate-pulse rounded-lg bg-white/70 align-middle" />
              ) : (
                <span>{practitionerName}</span>
              )}
              <span aria-hidden="true">👋</span>
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Here&apos;s your patient management overview
            </p>
          </div>

          {/* Row 1: 4 Compact KPI Cards */}
          <section
            aria-label="Key performance indicators"
            className="grid grid-cols-2 gap-3 lg:grid-cols-4"
          >
            <KpiStatCard
              title="Total Patients"
              value={totalPatients}
              icon={<Users className="h-[15px] w-[15px]" />}
              iconBgClass="bg-emerald-50 text-emerald-700"
              href="/patients"
              leftLabel="Active"
              leftValue={activePatients}
              rightLabel="Inactive"
              rightValue={inactivePatients}
              isLoading={isLoading && totalPatients === 0}
            />

            <KpiStatCard
              title="Active Patients"
              value={activePatients}
              icon={<UserCheck className="h-[15px] w-[15px]" />}
              iconBgClass="bg-blue-50 text-blue-600"
              href="/patients"
              leftLabel="In Care"
              leftValue={activePatients}
              rightLabel="Inactive"
              rightValue={inactivePatients}
              isLoading={isLoading && totalPatients === 0}
            />

            <KpiStatCard
              title="Appointments"
              value={appointmentMetrics.totalScheduled}
              icon={<CalendarCheck className="h-[15px] w-[15px]" />}
              iconBgClass="bg-teal-50 text-teal-600"
              href="/appointments?tab=upcoming"
              leftLabel="Completed"
              leftValue={appointmentMetrics.completed}
              rightLabel="Upcoming"
              rightValue={appointmentMetrics.upcoming}
              isLoading={isApptBusy && appointments.length === 0}
            />

            <KpiStatCard
              title="Appointment Requests"
              value={appointmentMetrics.pending}
              icon={<CalendarPlus className="h-[15px] w-[15px]" />}
              iconBgClass="bg-rose-50 text-rose-500"
              href="/appointments?tab=requests"
              leftLabel="Pending"
              leftValue={appointmentMetrics.pending}
              rightLabel="Reviewed"
              rightValue={appointmentMetrics.reviewed}
              isLoading={isApptBusy && appointments.length === 0}
            />
          </section>

          {/* Row 2: Compact Action Bar */}
          <DashboardActionBar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onRegisterClick={() => setIsRegisterOpen(true)}
          />

          {/* Row 3: Recent Patients Table */}
          <RecentPatientsCard
            patients={searchQuery.trim() ? patients : recentPatients}
            isLoading={isLoading}
            error={error}
            searchQuery={searchQuery}
            onRetry={handleRetryPatients}
            onEditPatient={(patient) => setEditingPatient(patient)}
          />
        </div>

        {/* Right Column: Live Upcoming Appointments */}
        <aside className="w-full shrink-0 lg:w-[310px] xl:w-[340px]">
          <UpcomingAppointmentsCard
            appointments={appointments}
            isLoading={isApptBusy}
            error={appointmentsError}
            onRetry={handleRetryAppointments}
            onSelectAppointment={(appt) => setSelectedAppointment(appt)}
          />
        </aside>
      </div>

      {/* Appointment Details Modal */}
      <AppointmentDetailsModal
        appointment={selectedAppointment}
        onClose={() => setSelectedAppointment(null)}
        onEdit={(appt) => {
          setSelectedAppointment(null);
          setEditingAppointment(appt);
        }}
      />

      {/* Edit Appointment Modal */}
      <AppointmentFormModal
        open={Boolean(editingAppointment)}
        onClose={() => setEditingAppointment(null)}
        activePractitioner={activePractitioner}
        appointment={editingAppointment}
        onSuccess={() => {
          setEditingAppointment(null);
          if (practitionerId) {
            void fetchAppointments(practitionerId);
          }
        }}
      />

      {/* Register New Patient Modal */}
      <Modal
        open={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        title="Register New Patient"
        description="Create a new HL7 FHIR R4 Patient resource."
        icon={<UserPlus className="h-[18px] w-[18px]" />}
      >
        <PatientForm
          key="dashboard-create-patient"
          onSuccess={handlePatientSaved}
          onCancel={() => setIsRegisterOpen(false)}
        />
      </Modal>

      {/* Edit Patient Modal */}
      <Modal
        open={Boolean(editingPatient)}
        onClose={() => setEditingPatient(null)}
        title="Edit Patient"
        description="Update demographics while preserving existing FHIR fields."
        icon={<Pencil className="h-[18px] w-[18px]" />}
      >
        <PatientForm
          key={editingPatient?.id ?? "dashboard-edit-patient"}
          patient={editingPatient}
          onSuccess={handlePatientSaved}
          onCancel={() => setEditingPatient(null)}
        />
      </Modal>
    </>
  );
}
