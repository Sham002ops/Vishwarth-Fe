"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, UserX } from "lucide-react";
import { recordRecentlyViewedPatient } from "@/app/lib/recently-viewed";
import { extractFhirError } from "@/app/lib/utils";
import type {
  Bundle,
  Condition,
  MedicationRequest,
  Observation,
  Patient,
} from "@/app/types/fhir";
import { ConditionsCard } from "@/components/patients/details/ConditionsCard";
import { MedicationsCard } from "@/components/patients/details/MedicationsCard";
import { PatientDemographicsHeader } from "@/components/patients/details/PatientDemographicsHeader";
import { VitalsSection } from "@/components/patients/details/VitalsSection";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/Card";

interface PatientDetailsViewProps {
  patientId: string;
}

const VITAL_LOINC_CODES =
  "8867-4,8310-5,9279-1,59408-5,8302-2,29463-7,39156-5,55284-4,85354-9";

async function fetchFhirJson<T>(url: string): Promise<{
  status: number;
  data: T;
}> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/fhir+json",
    },
  });

  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = text;
    }
  }

  if (!response.ok) {
    const err = new Error(
      extractFhirError(parsed, response.status, response.statusText)
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return { status: response.status, data: parsed as T };
}

function extractBundleResources<T extends { resourceType: string }>(
  bundle: Bundle<T> | null | undefined,
  expectedType: T["resourceType"]
): T[] {
  if (!bundle || !Array.isArray(bundle.entry)) return [];
  return bundle.entry
    .map((entry) => entry.resource)
    .filter(
      (resource): resource is T =>
        Boolean(resource) && resource?.resourceType === expectedType
    );
}

export function PatientDetailsView({ patientId }: PatientDetailsViewProps) {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [patientLoading, setPatientLoading] = useState(true);
  const [patientNotFound, setPatientNotFound] = useState(false);
  const [patientError, setPatientError] = useState<string | null>(null);

  const [observations, setObservations] = useState<Observation[]>([]);
  const [vitalsLoading, setVitalsLoading] = useState(true);
  const [vitalsError, setVitalsError] = useState<string | null>(null);

  const [conditions, setConditions] = useState<Condition[]>([]);
  const [conditionsLoading, setConditionsLoading] = useState(true);
  const [conditionsError, setConditionsError] = useState<string | null>(null);

  const [medications, setMedications] = useState<MedicationRequest[]>([]);
  const [medicationsLoading, setMedicationsLoading] = useState(true);
  const [medicationsError, setMedicationsError] = useState<string | null>(null);

  const encodedId = encodeURIComponent(patientId);

  const loadAllData = useCallback(async () => {
    setPatientLoading(true);
    setPatientNotFound(false);
    setPatientError(null);
    setVitalsLoading(true);
    setVitalsError(null);
    setConditionsLoading(true);
    setConditionsError(null);
    setMedicationsLoading(true);
    setMedicationsError(null);

    const [patientRes, obsRes, condRes, medRes] = await Promise.allSettled([
      fetchFhirJson<Patient>(`/api/fhir/Patient/${encodedId}`),
      fetchFhirJson<Bundle<Observation>>(
        `/api/fhir/Observation?subject=Patient/${encodedId}&code=${VITAL_LOINC_CODES}&_count=100`
      ),
      fetchFhirJson<Bundle<Condition>>(
        `/api/fhir/Condition?patient=${encodedId}&_count=100`
      ),
      fetchFhirJson<Bundle<MedicationRequest>>(
        `/api/fhir/MedicationRequest?patient=${encodedId}&_count=100`
      ),
    ]);

    if (patientRes.status === "fulfilled") {
      setPatient(patientRes.value.data);
      if (patientRes.value.data?.id) {
        recordRecentlyViewedPatient(patientRes.value.data.id);
      }
    } else {
      const err = patientRes.reason as Error & { status?: number };
      if (err?.status === 404 || err?.status === 410) {
        setPatientNotFound(true);
      } else {
        setPatientError(err?.message ?? "Failed to load patient record.");
      }
    }
    setPatientLoading(false);

    if (obsRes.status === "fulfilled") {
      setObservations(
        extractBundleResources(obsRes.value.data, "Observation")
      );
    } else {
      setVitalsError(
        obsRes.reason instanceof Error
          ? obsRes.reason.message
          : "Failed to load vital signs."
      );
    }
    setVitalsLoading(false);

    if (condRes.status === "fulfilled") {
      setConditions(
        extractBundleResources(condRes.value.data, "Condition")
      );
    } else {
      setConditionsError(
        condRes.reason instanceof Error
          ? condRes.reason.message
          : "Failed to load conditions."
      );
    }
    setConditionsLoading(false);

    if (medRes.status === "fulfilled") {
      setMedications(
        extractBundleResources(medRes.value.data, "MedicationRequest")
      );
    } else {
      setMedicationsError(
        medRes.reason instanceof Error
          ? medRes.reason.message
          : "Failed to load medications."
      );
    }
    setMedicationsLoading(false);
  }, [encodedId]);

  const retryVitals = useCallback(async () => {
    setVitalsLoading(true);
    setVitalsError(null);
    try {
      const res = await fetchFhirJson<Bundle<Observation>>(
        `/api/fhir/Observation?subject=Patient/${encodedId}&code=${VITAL_LOINC_CODES}&_count=100`
      );
      setObservations(extractBundleResources(res.data, "Observation"));
    } catch (err) {
      setVitalsError(
        err instanceof Error ? err.message : "Failed to load vital signs."
      );
    } finally {
      setVitalsLoading(false);
    }
  }, [encodedId]);

  const retryConditions = useCallback(async () => {
    setConditionsLoading(true);
    setConditionsError(null);
    try {
      const res = await fetchFhirJson<Bundle<Condition>>(
        `/api/fhir/Condition?patient=${encodedId}&_count=100`
      );
      setConditions(extractBundleResources(res.data, "Condition"));
    } catch (err) {
      setConditionsError(
        err instanceof Error ? err.message : "Failed to load conditions."
      );
    } finally {
      setConditionsLoading(false);
    }
  }, [encodedId]);

  const retryMedications = useCallback(async () => {
    setMedicationsLoading(true);
    setMedicationsError(null);
    try {
      const res = await fetchFhirJson<Bundle<MedicationRequest>>(
        `/api/fhir/MedicationRequest?patient=${encodedId}&_count=100`
      );
      setMedications(extractBundleResources(res.data, "MedicationRequest"));
    } catch (err) {
      setMedicationsError(
        err instanceof Error ? err.message : "Failed to load medications."
      );
    } finally {
      setMedicationsLoading(false);
    }
  }, [encodedId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAllData();
    }, 0);
    return () => clearTimeout(timer);
  }, [loadAllData]);

  if (patientLoading) {
    return (
      <div className="space-y-5" aria-busy="true">
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 animate-pulse rounded-full bg-slate-200/80" />
            <div className="space-y-2">
              <div className="h-6 w-48 animate-pulse rounded bg-slate-200/80" />
              <div className="h-4 w-32 animate-pulse rounded bg-slate-100" />
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (patientNotFound) {
    return (
      <Card padding="lg" className="mx-auto max-w-lg text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <UserX className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Patient not found
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          No HL7 FHIR R4 Patient resource was found for ID{" "}
          <code className="font-mono">{patientId}</code>.
        </p>
        <Link
          href="/patients"
          className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white transition hover:bg-[#0B5341]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Patients
        </Link>
      </Card>
    );
  }

  if (patientError || !patient) {
    return (
      <div className="space-y-4">
        <Link
          href="/patients"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F6B54]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Patients
        </Link>
        <Alert
          title="Unable to load patient record"
          message={patientError ?? "Unknown error"}
          onRetry={() => void loadAllData()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PatientDemographicsHeader
        patient={patient}
        onPatientUpdated={(updated) => setPatient(updated)}
      />

      <VitalsSection
        observations={observations}
        isLoading={vitalsLoading}
        error={vitalsError}
        onRetry={() => void retryVitals()}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ConditionsCard
          conditions={conditions}
          isLoading={conditionsLoading}
          error={conditionsError}
          onRetry={() => void retryConditions()}
        />
        <MedicationsCard
          medications={medications}
          isLoading={medicationsLoading}
          error={medicationsError}
          onRetry={() => void retryMedications()}
        />
      </div>
    </div>
  );
}
