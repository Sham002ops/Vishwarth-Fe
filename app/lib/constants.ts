import type { PatientGender } from "@/app/types/fhir";

export const PATIENT_GENDER_OPTIONS: ReadonlyArray<{
  value: PatientGender;
  label: string;
}> = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
  { value: "unknown", label: "Unknown" },
];

export const PATIENT_GENDER_LABELS: Record<PatientGender, string> = {
  male: "Male",
  female: "Female",
  other: "Other",
  unknown: "Unknown",
};
