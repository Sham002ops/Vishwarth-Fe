"use client";

import { useMemo, useState } from "react";
import { Activity, BarChart3, Table2 } from "lucide-react";
import {
  VITAL_DEFINITIONS,
  parseVitalObservations,
} from "@/app/lib/fhir-clinical";
import { cn } from "@/app/lib/utils";
import type { Observation } from "@/app/types/fhir";
import { VitalLineChartCard } from "@/components/patients/details/VitalLineChartCard";
import { VitalsTableView } from "@/components/patients/details/VitalsTableView";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/Card";

interface VitalsSectionProps {
  observations: Observation[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

export function VitalsSection({
  observations,
  isLoading,
  error,
  onRetry,
}: VitalsSectionProps) {
  const [viewMode, setViewMode] = useState<"chart" | "table">("chart");

  const parsed = useMemo(
    () => parseVitalObservations(observations),
    [observations]
  );

  return (
    <section aria-label="Vital Signs" className="space-y-3.5">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0F6B54]">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Vital Signs
            </h2>
            <p className="text-xs text-slate-500">
              {parsed.tableRows.length} total{" "}
              {parsed.tableRows.length === 1 ? "reading" : "readings"} recorded
            </p>
          </div>
        </div>

        {/* Frosted Segmented Toggle */}
        <div
          role="tablist"
          aria-label="Vital signs display mode"
          data-guide="vitals-view-toggle"
          className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-white/60 p-1 backdrop-blur-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "chart"}
            onClick={() => setViewMode("chart")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
              viewMode === "chart"
                ? "bg-[#0F6B54] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Chart View
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "table"}
            onClick={() => setViewMode("table")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
              viewMode === "table"
                ? "bg-[#0F6B54] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Table2 className="h-3.5 w-3.5" />
            Table View
          </button>
        </div>
      </div>

      {/* Error State */}
      {error ? (
        <Alert
          title="Unable to load vital signs"
          message={error}
          onRetry={onRetry}
        />
      ) : null}

      {/* Loading Skeletons */}
      {!error && isLoading ? (
        <div
          className="grid grid-cols-1 gap-4 md:grid-cols-2"
          aria-busy="true"
          aria-label="Loading vital signs"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card key={idx} padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="h-4 w-32 animate-pulse rounded bg-slate-200/80" />
                <div className="h-5 w-16 animate-pulse rounded bg-slate-200/80" />
              </div>
              <div className="h-[200px] animate-pulse rounded-xl bg-white/60" />
            </Card>
          ))}
        </div>
      ) : null}

      {/* Content */}
      {!error && !isLoading ? (
        viewMode === "chart" ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {VITAL_DEFINITIONS.map((def) => (
              <VitalLineChartCard
                key={def.key}
                definition={def}
                points={parsed.seriesByVital[def.key]}
              />
            ))}
          </div>
        ) : (
          <VitalsTableView rows={parsed.tableRows} />
        )
      ) : null}
    </section>
  );
}
