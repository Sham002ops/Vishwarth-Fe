"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
  Fingerprint,
  Mail,
  MapPin,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { PATIENT_GENDER_LABELS } from "@/app/lib/constants";
import {
  cn,
  extractFhirError,
  formatPractitionerAddress,
  formatPractitionerName,
  getPractitionerEmail,
  getPractitionerInitials,
  getPractitionerNpi,
} from "@/app/lib/utils";
import type { Appointment, Bundle } from "@/app/types/fhir";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";

export function PractitionerProfileView() {
  const {
    activePractitioner,
    loading: practitionerLoading,
    error: practitionerError,
  } = usePractitioner();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [appointmentsError, setAppointmentsError] = useState<string | null>(
    null
  );

  const practitionerId = activePractitioner?.id;

  const fetchPracticeAppointments = useCallback(async (id: string) => {
    setAppointmentsLoading(true);
    setAppointmentsError(null);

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
        setAppointmentsError(
          extractFhirError(payload, response.status, response.statusText)
        );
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
      setAppointmentsError(
        err instanceof Error
          ? err.message
          : "Failed to load practitioner appointments."
      );
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!practitionerId) return;
    const timer = setTimeout(() => {
      void fetchPracticeAppointments(practitionerId);
    }, 0);
    return () => clearTimeout(timer);
  }, [practitionerId, fetchPracticeAppointments]);

  if (practitionerLoading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 animate-pulse rounded-full bg-slate-200/80" />
            <div className="space-y-2">
              <div className="h-6 w-48 animate-pulse rounded bg-slate-200/80" />
              <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </Card>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card padding="lg" className="h-48 animate-pulse bg-white/40" />
          <Card padding="lg" className="h-48 animate-pulse bg-white/40" />
        </div>
      </div>
    );
  }

  if (practitionerError || !activePractitioner) {
    return (
      <div className="space-y-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F6B54]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
        <Alert
          title="Unable to load practitioner profile"
          message={
            practitionerError ??
            "No practitioner record is currently available."
          }
        />
      </div>
    );
  }

  const fullName = formatPractitionerName(activePractitioner);
  const initials = getPractitionerInitials(activePractitioner);
  const isActive = activePractitioner.active !== false;
  const genderLabel = activePractitioner.gender
    ? PATIENT_GENDER_LABELS[activePractitioner.gender] ??
      activePractitioner.gender
    : "Unknown";
  const email = getPractitionerEmail(activePractitioner);
  const npi = getPractitionerNpi(activePractitioner);
  const address = formatPractitionerAddress(activePractitioner);

  const upcomingCount = appointments.filter((a) =>
    ["booked", "arrived", "checked-in"].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "fulfilled"
  ).length;
  const pendingCount = appointments.filter((a) =>
    ["pending", "proposed", "waitlist"].includes(a.status)
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F6B54]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {/* 1. Header Glass Card */}
      <Card padding="lg">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <Avatar
              initials={initials}
              variant="solid-emerald"
              size="lg"
              className="h-16 w-16 text-lg shadow-sm"
            />
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-bold tracking-tight text-slate-900">
                  {fullName}
                </h1>
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                    isActive
                      ? "bg-emerald-50 text-[#0F6B54]"
                      : "bg-amber-50 text-amber-700"
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      isActive ? "bg-[#0F6B54]" : "bg-amber-500"
                    )}
                  />
                  {isActive ? "Active" : "Inactive"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-700">
                  <UserRound className="h-3.5 w-3.5 text-slate-400" />
                  {genderLabel}
                </span>
                {npi ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-700">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0F6B54]" />
                    <span className="font-mono">NPI: {npi}</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full bg-[#0F6B54] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(15,107,84,0.22)] transition hover:bg-[#0B5341] sm:self-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard Overview
          </Link>
        </div>
      </Card>

      {/* Bottom 2-Column Details */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 2. Contact & Clinic Details Card */}
        <Card padding="lg" className="space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Contact &amp; Clinic Details
          </h2>

          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/60 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
                <Mail className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Work Email
                </p>
                <p className="mt-0.5 truncate text-xs font-semibold text-slate-900">
                  {email ?? "Not provided"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/60 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0F6B54]">
                <MapPin className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  Clinic Address
                </p>
                <p className="mt-0.5 text-xs font-semibold text-slate-900">
                  {address ?? "Not provided"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-2xl border border-white/80 bg-white/60 p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600">
                <Fingerprint className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  FHIR Resource ID
                </p>
                <p className="mt-0.5 truncate font-mono text-xs font-semibold text-slate-900">
                  {activePractitioner.id ?? "—"}
                </p>
              </div>
            </div>
          </div>
        </Card>

        {/* 3. Live Practice Overview Card */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Live Practice Overview
            </h2>
            <span className="text-[11px] font-medium text-slate-500">
              HL7 FHIR R4 Appointments
            </span>
          </div>

          {appointmentsError ? (
            <Alert
              title="Unable to load practice overview"
              message={appointmentsError}
              onRetry={() => {
                if (practitionerId) {
                  void fetchPracticeAppointments(practitionerId);
                }
              }}
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CalendarCheck className="h-4 w-4 text-[#0F6B54]" />
                  <span>Total Appointments</span>
                </div>
                {appointmentsLoading ? (
                  <div className="mt-2 h-7 w-14 animate-pulse rounded bg-slate-200/80" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {appointments.length.toLocaleString()}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CalendarClock className="h-4 w-4 text-sky-600" />
                  <span>Upcoming / Booked</span>
                </div>
                {appointmentsLoading ? (
                  <div className="mt-2 h-7 w-14 animate-pulse rounded bg-slate-200/80" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {upcomingCount.toLocaleString()}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CalendarCheck className="h-4 w-4 text-emerald-600" />
                  <span>Completed</span>
                </div>
                {appointmentsLoading ? (
                  <div className="mt-2 h-7 w-14 animate-pulse rounded bg-slate-200/80" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {completedCount.toLocaleString()}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-white/80 bg-white/60 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <CalendarPlus className="h-4 w-4 text-rose-500" />
                  <span>Pending Requests</span>
                </div>
                {appointmentsLoading ? (
                  <div className="mt-2 h-7 w-14 animate-pulse rounded bg-slate-200/80" />
                ) : (
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {pendingCount.toLocaleString()}
                  </p>
                )}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
