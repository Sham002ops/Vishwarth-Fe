import { Suspense } from "react";
import type { Metadata } from "next";
import { AppointmentsView } from "@/components/appointments/AppointmentsView";

export const metadata: Metadata = {
  title: "Appointments | FHIR Practitioner Platform",
  description:
    "Manage HL7 FHIR R4 appointments, requests, and clinical schedule.",
};

export default function AppointmentsPage() {
  return (
    <div className="mx-auto max-w-[1440px]">
      <Suspense
        fallback={
          <div className="space-y-4" aria-busy="true">
            <div className="h-10 w-48 animate-pulse rounded-xl bg-white/60" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-2xl bg-white/55"
                />
              ))}
            </div>
          </div>
        }
      >
        <AppointmentsView />
      </Suspense>
    </div>
  );
}
