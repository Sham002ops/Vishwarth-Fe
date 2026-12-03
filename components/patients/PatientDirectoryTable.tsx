"use client";

import Link from "next/link";
import { ArrowRight, Pencil, Users } from "lucide-react";
import { PATIENT_GENDER_LABELS } from "@/app/lib/constants";
import {
  calculatePatientAge,
  formatBirthDate,
  formatPatientName,
  getPatientInitials,
  cn,
} from "@/app/lib/utils";
import type { Patient } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Avatar, type AvatarVariant } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";

interface PatientDirectoryTableProps {
  patients: Patient[];
  isLoading: boolean;
  error: string | null;
  hasActiveFilter: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onEditPatient: (patient: Patient) => void;
  onCreatePatient: () => void;
}

const GRID_COLS =
  "md:grid-cols-[2.1fr_0.9fr_1.1fr_0.95fr_1.25fr_1.1fr_148px]";

const AVATAR_CYCLE: AvatarVariant[] = ["emerald", "blue", "indigo", "amber", "coral"];

function computeProfileCompleteness(patient: Patient): number {
  let populated = 0;
  const totalFields = 5;

  if (Array.isArray(patient.name) && patient.name.length > 0) populated += 1;
  if (patient.gender) populated += 1;
  if (patient.birthDate) populated += 1;
  if (Array.isArray(patient.telecom) && patient.telecom.length > 0) populated += 1;
  if (Array.isArray(patient.address) && patient.address.length > 0) populated += 1;

  return Math.round((populated / totalFields) * 100);
}

function getCompletenessBarColor(percent: number): string {
  if (percent >= 80) return "bg-[#0F6B54]";
  if (percent >= 60) return "bg-sky-500";
  return "bg-amber-500";
}

function renderGenderBadge(gender?: Patient["gender"]) {
  const label = gender ? PATIENT_GENDER_LABELS[gender] ?? gender : "Unknown";

  if (gender === "male") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB]">
        <span aria-hidden="true">♂</span>
        <span>{label}</span>
      </span>
    );
  }

  if (gender === "female") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#E11D48]">
        <span aria-hidden="true">♀</span>
        <span>{label}</span>
      </span>
    );
  }

  return <span className="text-xs font-medium text-slate-600">{label}</span>;
}

export function PatientDirectoryTable({
  patients,
  isLoading,
  error,
  hasActiveFilter,
  onRetry,
  onClearFilters,
  onEditPatient,
  onCreatePatient,
}: PatientDirectoryTableProps) {
  return (
    <div
      data-guide="patients-table"
      className="rounded-3xl border border-slate-300/85 bg-white/45 p-2.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] backdrop-blur-md sm:p-3"
    >
      {/* Header Row */}
      <div
        className={cn(
          "hidden grid-cols-1 items-center gap-3 px-4 py-2 text-[11px] font-medium text-slate-400 md:grid",
          GRID_COLS
        )}
      >
        <span>Patient</span>
        <span>Gender</span>
        <span>Date of Birth</span>
        <span>Status</span>
        <span>Profile</span>
        <span>Last Updated</span>
        <span className="text-right">Actions</span>
      </div>

      {/* Error State */}
      {error ? (
        <div className="rounded-2xl bg-white p-4">
          <Alert
            title="Unable to load patients"
            message={error}
            onRetry={onRetry}
          />
        </div>
      ) : null}

      {/* Floating-Row Skeletons */}
      {!error && isLoading ? (
        <div className="space-y-1.5" aria-busy="true" aria-label="Loading patients">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="grid grid-cols-1 items-center gap-3 rounded-2xl bg-white px-4 py-3 md:grid-cols-[2.2fr_1fr_1.1fr_1fr_1.3fr_1.1fr_auto]"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-32 animate-pulse rounded bg-slate-200" />
                  <div className="h-2.5 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="hidden h-3.5 w-14 animate-pulse rounded bg-slate-100 md:block" />
              <div className="hidden h-3.5 w-20 animate-pulse rounded bg-slate-100 md:block" />
              <div className="hidden h-5 w-16 animate-pulse rounded-full bg-slate-100 md:block" />
              <div className="hidden h-2 w-24 animate-pulse rounded-full bg-slate-100 md:block" />
              <div className="hidden h-3.5 w-20 animate-pulse rounded bg-slate-100 md:block" />
              <div className="h-7 w-16 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty State */}
      {!error && !isLoading && patients.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-12 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E6F4F0] text-[#0F6B54]">
            <Users className="h-5 w-5" />
          </div>
          <h2 className="mt-3 text-sm font-semibold text-slate-900">
            {hasActiveFilter ? "No matching patients found" : "No patients yet"}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            {hasActiveFilter
              ? "No patient records matched your current search or filter."
              : "Get started by adding your first patient to the FHIR R4 server."}
          </p>
          <div className="mt-4">
            {hasActiveFilter ? (
              <Button variant="outline" size="sm" onClick={onClearFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={onCreatePatient}>
                Add patient
              </Button>
            )}
          </div>
        </div>
      ) : null}

      {/* Floating Patient Rows */}
      {!error && !isLoading && patients.length > 0 ? (
        <div className="space-y-1.5">
          {patients.map((patient, index) => {
            const fullName = formatPatientName(patient);
            const initials = getPatientInitials(fullName);
            const avatarVariant = AVATAR_CYCLE[index % AVATAR_CYCLE.length];
            const patientId = patient.id;
            const shortId = patientId ? patientId.slice(0, 8) : "—";
            const ageLabel = calculatePatientAge(patient.birthDate);
            const dobLabel = formatBirthDate(patient.birthDate);
            const lastUpdatedLabel = formatBirthDate(patient.meta?.lastUpdated);
            const isActive = patient.active !== false;
            const completeness = computeProfileCompleteness(patient);

            return (
              <div
                key={patientId ?? `patient-row-${index}`}
                className={cn(
                  "grid grid-cols-1 items-center gap-3 rounded-2xl border border-slate-300/85 bg-white/90 px-4 py-3 shadow-2xs backdrop-blur-md transition hover:border-slate-400/80 hover:bg-white",
                  GRID_COLS
                )}
              >
                {/* Col 1: Patient */}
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
                        {fullName}
                      </Link>
                    ) : (
                      <span className="block truncate text-[13px] font-semibold text-slate-900">
                        {fullName}
                      </span>
                    )}
                    <p
                      className="truncate text-[11px] text-slate-400"
                      title={patientId ? `ID: ${patientId}` : undefined}
                    >
                      #{shortId} · {ageLabel}
                    </p>
                  </div>
                </div>

                {/* Col 2: Gender */}
                <div className="flex items-center justify-between md:block">
                  <span className="text-[11px] font-medium text-slate-400 md:hidden">
                    Gender
                  </span>
                  {renderGenderBadge(patient.gender)}
                </div>

                {/* Col 3: Date of Birth */}
                <div className="flex items-center justify-between md:block">
                  <span className="text-[11px] font-medium text-slate-400 md:hidden">
                    Date of Birth
                  </span>
                  <span className="text-xs font-medium text-slate-700">
                    {dobLabel}
                  </span>
                </div>

                {/* Col 4: Status Pill */}
                <div className="flex items-center justify-between md:block">
                  <span className="text-[11px] font-medium text-slate-400 md:hidden">
                    Status
                  </span>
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

                {/* Col 5: Profile Completeness */}
                <div className="flex items-center justify-between gap-2 md:justify-start">
                  <span className="text-[11px] font-medium text-slate-400 md:hidden">
                    Profile
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          getCompletenessBarColor(completeness)
                        )}
                        style={{ width: `${completeness}%` }}
                      />
                    </div>
                    <span className="text-xs font-medium text-slate-500">
                      {completeness}%
                    </span>
                  </div>
                </div>

                {/* Col 6: Last Updated */}
                <div className="flex items-center justify-between md:block">
                  <span className="text-[11px] font-medium text-slate-400 md:hidden">
                    Last Updated
                  </span>
                  <span className="text-xs text-slate-500">
                    {lastUpdatedLabel}
                  </span>
                </div>

                {/* Col 7: Row Actions */}
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEditPatient(patient)}
                    disabled={!patientId}
                    title="Edit patient"
                    aria-label={`Edit ${fullName}`}
                    className="flex h-8 items-center gap-1 rounded-full border border-sky-200/90 bg-sky-50 px-2.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-600 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  {patientId ? (
                    <Link
                      href={`/patients/${encodeURIComponent(patientId)}`}
                      data-guide="patient-view-btn"
                      className="flex h-8 items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-3 text-xs font-semibold text-[#0F6B54] transition hover:bg-[#0F6B54] hover:text-white"
                    >
                      View
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
