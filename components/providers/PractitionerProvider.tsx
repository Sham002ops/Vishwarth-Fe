"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { extractFhirError } from "@/app/lib/utils";
import type { Bundle, Practitioner } from "@/app/types/fhir";

const DEFAULT_PRACTITIONER_ID = "4331a717-80a3-358e-9ee4-d80efc264f45";
const STORAGE_KEY = "vishvarth_active_practitioner_id";

interface PractitionerContextValue {
  practitioners: Practitioner[];
  activePractitioner: Practitioner | null;
  setActivePractitioner: (practitioner: Practitioner) => void;
  loading: boolean;
  error: string | null;
}

const PractitionerContext = createContext<PractitionerContextValue | undefined>(
  undefined
);

export function PractitionerProvider({ children }: { children: ReactNode }) {
  const [practitioners, setPractitioners] = useState<Practitioner[]>([]);
  const [activePractitioner, setActivePractitionerState] =
    useState<Practitioner | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const setActivePractitioner = useCallback((practitioner: Practitioner) => {
    setActivePractitionerState(practitioner);
    if (practitioner.id && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, practitioner.id);
      } catch {
        // Ignore storage quota / privacy mode errors
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPractitioners() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/fhir/Practitioner?_count=50", {
          method: "GET",
          headers: {
            Accept: "application/fhir+json",
          },
          signal: controller.signal,
        });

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
          setError(
            extractFhirError(payload, response.status, response.statusText)
          );
          return;
        }

        const bundle = payload as Bundle<Practitioner> | null;
        const list = (Array.isArray(bundle?.entry) ? bundle.entry : [])
          .map((e) => e.resource)
          .filter(
            (r): r is Practitioner =>
              Boolean(r) && r?.resourceType === "Practitioner"
          );

        setPractitioners(list);

        if (list.length > 0) {
          let storedId: string | null = null;
          try {
            storedId = window.localStorage.getItem(STORAGE_KEY);
          } catch {
            storedId = null;
          }

          const matchedStored = storedId
            ? list.find((p) => p.id === storedId)
            : undefined;
          const matchedDefault = list.find(
            (p) => p.id === DEFAULT_PRACTITIONER_ID
          );
          const chosen = matchedStored ?? matchedDefault ?? list[0];

          setActivePractitionerState(chosen);
          if (chosen.id) {
            try {
              window.localStorage.setItem(STORAGE_KEY, chosen.id);
            } catch {
              // Ignore storage errors
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load practitioners from FHIR server."
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadPractitioners();

    return () => {
      controller.abort();
    };
  }, []);

  return (
    <PractitionerContext.Provider
      value={{
        practitioners,
        activePractitioner,
        setActivePractitioner,
        loading,
        error,
      }}
    >
      {children}
    </PractitionerContext.Provider>
  );
}

export function usePractitioner(): PractitionerContextValue {
  const ctx = useContext(PractitionerContext);
  if (!ctx) {
    throw new Error(
      "usePractitioner must be used within a PractitionerProvider"
    );
  }
  return ctx;
}
