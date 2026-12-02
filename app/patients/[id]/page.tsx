import { Suspense } from "react";
import type { Metadata } from "next";
import { PatientDetailsView } from "@/components/patients/details/PatientDetailsView";
import { Card } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Patient Details | FHIR Practitioner Platform",
  description:
    "View HL7 FHIR R4 patient demographics, vital signs, conditions, and medications.",
};

interface PatientDetailPageProps {
  params: Promise<{ id: string }>;
}

function PatientDetailsSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Loading patient details">
      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 animate-pulse rounded-full bg-slate-200/80" />
          <div className="space-y-2">
            <div className="h-6 w-48 animate-pulse rounded bg-slate-200/80" />
            <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <Card key={idx} padding="md" className="h-44 animate-pulse bg-white/60" />
        ))}
      </div>
    </div>
  );
}

async function PatientDetailsLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PatientDetailsView patientId={decodeURIComponent(id)} />;
}

export default function PatientDetailPage({ params }: PatientDetailPageProps) {
  return (
    <div className="mx-auto max-w-[1440px]">
      <Suspense fallback={<PatientDetailsSkeleton />}>
        <PatientDetailsLoader params={params} />
      </Suspense>
    </div>
  );
}
