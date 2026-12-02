"use client";

import Link from "next/link";
import { ArrowRight, Pencil, Users } from "lucide-react";
import { PATIENT_GENDER_LABELS } from "@/app/lib/constants";
import {
  calculatePatientAge,
  formatBirthDate,
  formatPatientName,
  getPatientInitials,
} from "@/app/lib/utils";
import type { Patient } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Avatar, type AvatarVariant } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";

interface RecentPatientsCardProps {
  patients: Patient[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  onRetry: () => void;
  onEditPatient: (patient: Patient) => void;
}

const AVATAR_CYCLE: AvatarVariant[] = ["emerald", "blue", "indigo", "amber"];

function renderGender(gender?: Patient["gender"]) {
  const label = gender ? PATIENT_GENDER_LABELS[gender] ?? gender : "Unknown";

  if (gender === "male") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB]">
        <span aria-hidden="true">♂</span>
        <span>{label}</span>
      </span>
    );
  }

  if (gender === "female") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E11D48]">
        <span aria-hidden="true">♀</span>
        <span>{label}</span>
      </span>
    );
  }

  return <span className="text-sm text-slate-600">{label}</span>;
}

export function RecentPatientsCard({
  patients,
  isLoading,
  error,
  searchQuery,
  onRetry,
  onEditPatient,
}: RecentPatientsCardProps) {
  const displayedPatients = patients.slice(0, 6);

  return (
    <Card id="recent-patients" padding="none" className="overflow-hidden">
      {/* Card Header */}
      <div className="flex items-center justify-between border-b border-slate-200/90 bg-slate-50/70 px-6 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F4F0]/80 text-[#0F6B54]">
            <Users className="h-4 w-4" />
          </span>
          <h2 className="text-base font-semibold text-slate-900">
            Recent Patients
          </h2>
        </div>

        <Link
          href="/patients"
          className="inline-flex items-center gap-1 text-sm font-medium text-[#0F6B54] transition-colors hover:text-[#0B5341]"
        >
          View All
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Error State */}
      {error ? (
        <div className="p-6">
          <Alert
            title="Unable to load FHIR patients"
            message={error}
            onRetry={onRetry}
          />
        </div>
      ) : null}

      {/* Loading Skeleton Rows */}
      {!error && isLoading ? (
        <div className="divide-y divide-[#EEF5F1] px-6 py-2" aria-busy="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 py-4"
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-slate-200" />
                <div className="space-y-2">
                  <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
              <div className="hidden h-4 w-12 animate-pulse rounded bg-slate-100 sm:block" />
              <div className="hidden h-4 w-16 animate-pulse rounded bg-slate-100 md:block" />
              <div className="h-8 w-20 animate-pulse rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : null}

      {/* Empty State */}
      {!error && !isLoading && displayedPatients.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">
            {searchQuery.trim()
              ? `No patients matched "${searchQuery.trim()}".`
              : "No recently viewed patients yet."}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery.trim()
              ? "Try another search term or clear the filter."
              : "Open any patient chart from the directory to see them here."}
          </p>
        </div>
      ) : null}

      {/* Responsive Table */}
      {!error && !isLoading && displayedPatients.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/80">
            <thead>
              <tr className="bg-slate-50/60 text-left text-xs font-medium text-slate-600">
                <th scope="col" className="px-3 py-2.5 pl-5">
                  Patient
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Age
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Gender
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Last Visit
                </th>
                <th scope="col" className="px-3 py-2.5">
                  Conditions
                </th>
                <th scope="col" className="px-3 py-2.5 pr-5 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80">
              {displayedPatients.map((patient, index) => {
                const fullName = formatPatientName(patient);
                const initials = getPatientInitials(fullName);
                const avatarVariant = AVATAR_CYCLE[index % AVATAR_CYCLE.length];
                const ageLabel = calculatePatientAge(patient.birthDate);
                const lastVisit = formatBirthDate(
                  patient.meta?.lastUpdated ?? patient.birthDate
                );
                const patientId = patient.id;
                const shortMrn = patientId ? patientId.slice(0, 8) : "—";

                return (
                  <tr
                    key={patientId ?? `recent-patient-${index}`}
                    className="transition-colors hover:bg-white/60"
                  >
                    <td className="whitespace-nowrap px-3 py-2.5 pl-5">
                      <div className="flex items-center gap-2.5">
                        <Avatar
                          initials={initials}
                          variant={avatarVariant}
                          size="sm"
                        />
                        <div>
                          {patientId ? (
                            <Link
                              href={`/patients/${encodeURIComponent(patientId)}`}
                              className="text-sm font-semibold text-slate-900 hover:text-[#0F6B54] hover:underline"
                            >
                              {fullName}
                            </Link>
                          ) : (
                            <span className="text-sm font-semibold text-slate-900">
                              {fullName}
                            </span>
                          )}
                          <p
                            className="text-[11px] text-slate-500"
                            title={patientId ? `MRN: ${patientId}` : undefined}
                          >
                            MRN: {shortMrn}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs font-medium text-slate-700">
                      {ageLabel}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {renderGender(patient.gender)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-600">
                      {lastVisit}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-slate-400">
                      —
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 pr-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {patientId ? (
                          <Link
                            href={`/patients/${encodeURIComponent(patientId)}`}
                            className="inline-flex h-7 items-center gap-1 rounded-full border border-white/80 bg-white/65 px-2.5 text-xs font-medium text-slate-700 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0F6B54]"
                          >
                            View
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onEditPatient(patient)}
                          disabled={!patientId}
                          title="Edit patient"
                          aria-label={`Edit ${fullName}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-white/65 text-slate-600 backdrop-blur-sm transition-colors hover:bg-white hover:text-[#0F6B54] disabled:opacity-40 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}
