"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Pencil } from "lucide-react";
import { PATIENT_GENDER_LABELS } from "@/app/lib/constants";
import {
  calculatePatientAge,
  cn,
  formatBirthDate,
  formatPatientName,
  getPatientInitials,
} from "@/app/lib/utils";
import type { Patient } from "@/app/types/fhir";
import { PatientForm } from "@/components/patients/patient-form";
import { Avatar } from "@/components/ui/Avatar";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/modal";

interface PatientDemographicsHeaderProps {
  patient: Patient;
  onPatientUpdated: (updated: Patient) => void;
}

export function PatientDemographicsHeader({
  patient,
  onPatientUpdated,
}: PatientDemographicsHeaderProps) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fullName = formatPatientName(patient);
  const initials = getPatientInitials(fullName);
  const ageLabel = calculatePatientAge(patient.birthDate);
  const dobLabel = formatBirthDate(patient.birthDate);
  const isActive = patient.active !== false;
  const genderLabel = patient.gender
    ? PATIENT_GENDER_LABELS[patient.gender] ?? patient.gender
    : "Unknown";

  return (
    <div className="space-y-3">
      <Link
        href="/patients"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F6B54]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Patients
      </Link>

      <Card padding="md" className="p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4 sm:items-center">
            <Avatar
              initials={initials}
              variant="emerald"
              size="lg"
              className="h-14 w-14 text-base"
            />
            <div className="min-w-0 space-y-2">
              <div>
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
                <p className="mt-0.5 text-xs text-slate-500">
                  MRN: <span className="font-mono">{patient.id ?? "—"}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Gender Pill */}
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium backdrop-blur-sm",
                    patient.gender === "male"
                      ? "text-[#2563EB]"
                      : patient.gender === "female"
                        ? "text-[#E11D48]"
                        : "text-slate-700"
                  )}
                >
                  {patient.gender === "male" ? (
                    <span aria-hidden="true">♂</span>
                  ) : patient.gender === "female" ? (
                    <span aria-hidden="true">♀</span>
                  ) : null}
                  {genderLabel}
                </span>

                {/* DOB & Age Pill */}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-medium text-slate-700 backdrop-blur-sm">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  <span>
                    DOB: {dobLabel}
                    {ageLabel !== "—" ? ` (${ageLabel})` : ""}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-white/80 bg-white/75 px-4 text-xs font-semibold text-slate-700 shadow-2xs backdrop-blur-md transition hover:bg-white hover:text-[#0F6B54] sm:self-auto cursor-pointer"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Patient
          </button>
        </div>
      </Card>

      <Modal
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Patient"
        description="Update demographics while preserving existing FHIR fields."
        icon={<Pencil className="h-[18px] w-[18px]" />}
      >
        <PatientForm
          key={patient.id ?? "detail-edit-patient"}
          patient={patient}
          onSuccess={(saved) => {
            setIsEditOpen(false);
            onPatientUpdated(saved);
          }}
          onCancel={() => setIsEditOpen(false)}
        />
      </Modal>
    </div>
  );
}
