"use client";

import { useState } from "react";
import {
  VITAL_DEFINITIONS,
  type VitalKey,
  type VitalTableRow,
} from "@/app/lib/fhir-clinical";
import { cn } from "@/app/lib/utils";
import { Card } from "@/components/ui/Card";

interface VitalsTableViewProps {
  rows: VitalTableRow[];
}

export function VitalsTableView({ rows }: VitalsTableViewProps) {
  const [selectedVital, setSelectedVital] = useState<VitalKey | "all">("all");

  const filteredRows =
    selectedVital === "all"
      ? rows
      : rows.filter((row) => row.vitalKey === selectedVital);

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Vital Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/60 bg-white/35 px-4 py-3">
        <button
          type="button"
          onClick={() => setSelectedVital("all")}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer",
            selectedVital === "all"
              ? "bg-[#0F6B54] text-white shadow-xs"
              : "border border-white/80 bg-white/65 text-slate-600 hover:bg-white"
          )}
        >
          All ({rows.length})
        </button>
        {VITAL_DEFINITIONS.map((def) => {
          const count = rows.filter((r) => r.vitalKey === def.key).length;
          if (count === 0) return null;
          const isActive = selectedVital === def.key;
          return (
            <button
              key={def.key}
              type="button"
              onClick={() => setSelectedVital(def.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition cursor-pointer",
                isActive
                  ? "bg-[#0F6B54] text-white shadow-xs"
                  : "border border-white/80 bg-white/65 text-slate-600 hover:bg-white"
              )}
            >
              {def.label} ({count})
            </button>
          );
        })}
      </div>

      {filteredRows.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-slate-500">
          No vital sign readings recorded.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/50">
            <thead>
              <tr className="bg-white/35 text-left text-xs font-medium text-slate-600">
                <th scope="col" className="px-5 py-3">
                  Vital Sign
                </th>
                <th scope="col" className="px-4 py-3">
                  Date &amp; Time
                </th>
                <th scope="col" className="px-4 py-3">
                  Value
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  LOINC Code
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {filteredRows.map((row) => (
                <tr
                  key={row.id}
                  className="transition-colors hover:bg-white/60"
                >
                  <td className="whitespace-nowrap px-5 py-3 text-xs font-semibold text-slate-900">
                    {row.vitalLabel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {row.dateTimeLabel}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs font-bold text-slate-900">
                    {row.displayValue}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-[11px] text-slate-500">
                    {row.loincCode}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
