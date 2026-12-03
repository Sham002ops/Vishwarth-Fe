"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pencil, Search, SlidersHorizontal, UserPlus, X } from "lucide-react";
import { extractFhirError, formatPatientName } from "@/app/lib/utils";
import type { Bundle, Patient } from "@/app/types/fhir";
import { PatientDirectoryTable } from "@/components/patients/PatientDirectoryTable";
import { PatientFilterTabs, type PatientFilterCounts, type PatientFilterKey } from "@/components/patients/PatientFilterTabs";
import { PatientGenderOverviewCard } from "@/components/patients/PatientGenderOverviewCard";
import { PatientStatsStrip } from "@/components/patients/PatientStatsStrip";
import { PatientForm } from "@/components/patients/patient-form";
import { Pagination } from "@/components/ui/Pagination";
import { Modal } from "@/components/ui/modal";

type SortMode = "recent" | "name";
const PATIENTS_PER_PAGE = 8;

export function PatientDirectory() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [activeFilter, setActiveFilter] = useState<PatientFilterKey>("all");
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchPatients = useCallback(async (query: string) => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsLoading(true);
    setError(null);

    const trimmed = query.trim();
    const url = trimmed
      ? `/api/fhir/Patient?name=${encodeURIComponent(trimmed)}&_count=100`
      : "/api/fhir/Patient?_count=100";

    try {
      const response = await fetch(url, {
        method: "GET",
        headers: {
          Accept: "application/fhir+json",
        },
        signal: controller.signal,
      });

      const responseText = await response.text();
      let payload: unknown = null;
      if (responseText) {
        try {
          payload = JSON.parse(responseText) as unknown;
        } catch {
          payload = responseText;
        }
      }

      if (!response.ok) {
        setError(extractFhirError(payload, response.status, response.statusText));
        setPatients([]);
        return;
      }

      const bundle = payload as Bundle<Patient> | null;
      const entries = Array.isArray(bundle?.entry) ? bundle.entry : [];
      const extracted = entries
        .map((entry) => entry.resource)
        .filter(
          (resource): resource is Patient =>
            Boolean(resource) && resource?.resourceType === "Patient"
        );

      setPatients(extracted);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load patients from FHIR server."
      );
      setPatients([]);
    } finally {
      if (abortControllerRef.current === controller) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchPatients(searchInput);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [searchInput, fetchPatients]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const filterCounts: PatientFilterCounts = useMemo(() => {
    let active = 0;
    let male = 0;
    let female = 0;
    let other = 0;

    for (const p of patients) {
      if (p.active !== false) active += 1;
      if (p.gender === "male") male += 1;
      else if (p.gender === "female") female += 1;
      else other += 1;
    }

    return {
      all: patients.length,
      active,
      male,
      female,
      other,
    };
  }, [patients]);

  const displayedPatients = useMemo(() => {
    const filtered = patients.filter((p) => {
      if (activeFilter === "active") return p.active !== false;
      if (activeFilter === "male") return p.gender === "male";
      if (activeFilter === "female") return p.gender === "female";
      if (activeFilter === "other") {
        return p.gender !== "male" && p.gender !== "female";
      }
      return true;
    });

    const sorted = [...filtered];
    if (sortMode === "name") {
      sorted.sort((a, b) =>
        formatPatientName(a).localeCompare(formatPatientName(b))
      );
    } else {
      sorted.sort((a, b) => {
        const dateA = a.meta?.lastUpdated ?? "";
        const dateB = b.meta?.lastUpdated ?? "";
        return dateB.localeCompare(dateA);
      });
    }

    return sorted;
  }, [patients, activeFilter, sortMode]);

  function handleClearFilters() {
    setSearchInput("");
    setActiveFilter("all");
    setCurrentPage(1);
  }

  const paginatedPatients = useMemo(() => {
    const startIdx = (currentPage - 1) * PATIENTS_PER_PAGE;
    return displayedPatients.slice(startIdx, startIdx + PATIENTS_PER_PAGE);
  }, [displayedPatients, currentPage]);

  function handleRetry() {
    void fetchPatients(searchInput);
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    void fetchPatients(searchInput);
  }

  function handleEditSuccess() {
    setEditingPatient(null);
    void fetchPatients(searchInput);
  }

  const hasActiveFilter = Boolean(searchInput.trim()) || activeFilter !== "all";

  return (
    <div className="space-y-4">
      {/* Two-Sided Page Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Patients
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {patients.length.toLocaleString()} patients in FHIR R4 directory
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Compact Pill Search Input */}
          <div className="relative flex-1 sm:flex-initial">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              data-guide="patients-search-input"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search patients by name..."
              aria-label="Search patients by name"
              className="h-9 w-full rounded-full border border-slate-300/90 bg-white/85 pl-8.5 pr-8 text-xs text-slate-900 shadow-2xs backdrop-blur-md placeholder:text-slate-400 focus:border-[#0F6B54] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F6B54]/15 sm:w-64"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setCurrentPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Sort Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setSortMode((prev) => (prev === "recent" ? "name" : "recent"));
              setCurrentPage(1);
            }}
            title={
              sortMode === "recent"
                ? "Sorted by Recently Updated (click for Name A–Z)"
                : "Sorted by Name A–Z (click for Recently Updated)"
            }
            aria-label={`Toggle sort order (currently ${
              sortMode === "recent" ? "Recently Updated" : "Name A–Z"
            })`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-300/90 bg-white/85 text-slate-600 shadow-2xs backdrop-blur-md transition-colors hover:border-slate-400/80 hover:bg-white hover:text-[#0F6B54] cursor-pointer"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>

          {/* Primary Add Patient CTA */}
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0F6B54] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#0B5341] cursor-pointer"
          >
            <UserPlus className="h-3.5 w-3.5" />
            Add patient
          </button>
        </div>
      </div>

      {/* 4 Compact Horizontal KPI Cards */}
      <PatientStatsStrip
        patients={patients}
        isLoading={isLoading && patients.length === 0}
      />

      {/* Gender Pie Chart + Dynamic Narrative */}
      <PatientGenderOverviewCard
        patients={patients}
        isLoading={isLoading && patients.length === 0}
      />

      {/* Pill Filter Bar */}
      <PatientFilterTabs
        activeFilter={activeFilter}
        counts={filterCounts}
        onChange={(filter) => {
          setActiveFilter(filter);
          setCurrentPage(1);
        }}
      />

      {/* Floating-Row Patient Table */}
      <PatientDirectoryTable
        patients={paginatedPatients}
        isLoading={isLoading}
        error={error}
        hasActiveFilter={hasActiveFilter}
        onRetry={handleRetry}
        onClearFilters={handleClearFilters}
        onEditPatient={(patient) => setEditingPatient(patient)}
        onCreatePatient={() => setIsCreateOpen(true)}
      />

      <Pagination
        currentPage={currentPage}
        totalItems={displayedPatients.length}
        pageSize={PATIENTS_PER_PAGE}
        onPageChange={setCurrentPage}
      />

      {/* Create Patient Modal */}
      <Modal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Register New Patient"
        description="Create a new HL7 FHIR R4 Patient resource."
        icon={<UserPlus className="h-[18px] w-[18px]" />}
      >
        <PatientForm
          key="create-patient"
          onSuccess={handleCreateSuccess}
          onCancel={() => setIsCreateOpen(false)}
        />
      </Modal>

      {/* Edit Patient Modal */}
      <Modal
        open={Boolean(editingPatient)}
        onClose={() => setEditingPatient(null)}
        title="Edit Patient"
        description="Update demographics while preserving existing FHIR fields."
        icon={<Pencil className="h-[18px] w-[18px]" />}
      >
        <PatientForm
          key={editingPatient?.id ?? "edit-patient"}
          patient={editingPatient}
          onSuccess={handleEditSuccess}
          onCancel={() => setEditingPatient(null)}
        />
      </Modal>
    </div>
  );
}
