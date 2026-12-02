import type { Metadata } from "next";
import { PatientDetailsView } from "@/components/patients/details/PatientDetailsView";

export const metadata: Metadata = {
  title: "Patient Details | FHIR Practitioner Platform",
  description:
    "View HL7 FHIR R4 patient demographics, vital signs, conditions, and medications.",
};

interface PatientDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PatientDetailPage({
  params,
}: PatientDetailPageProps) {
  const { id } = await params;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PatientDetailsView patientId={decodeURIComponent(id)} />
    </div>
  );
}
