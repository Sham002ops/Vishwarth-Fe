import type { Metadata } from "next";
import { PatientDirectory } from "@/components/patients/patient-directory";

export const metadata: Metadata = {
  title: "Patients | FHIR Practitioner Platform",
  description: "Search, register, and manage HL7 FHIR R4 patients.",
};

export default function PatientsPage() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <PatientDirectory />
    </div>
  );
}
