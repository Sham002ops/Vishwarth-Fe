"use client";

import { useMemo, useState } from "react";
import { Pill } from "lucide-react";
import { parseMedicationRequest } from "@/app/lib/fhir-clinical";
import { cn } from "@/app/lib/utils";
import type { MedicationRequest } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

interface MedicationsCardProps {
  medications: MedicationRequest[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getMedicationBadgeColor(status: string): BadgeColor {
  if (status === "active") return "emerald";
  if (status === "completed") return "neutral";
  if (status === "stopped" || status === "cancelled" || status === "entered-in-error") {
    return "red";
  }
  if (status === "on-hold") return "amber";
  return "blue";
}

export function MedicationsCard({
  medications,
  isLoading,
  error,
  onRetry,
}: MedicationsCardProps) {
  const [filter, setFilter] = useState<"all" | "active">("all");

  const parsed = useMemo(
    () => medications.map((m, idx) => parseMedicationRequest(m, idx)),
    [medications]
  );

  const displayed = useMemo(
    () => (filter === "active" ? parsed.filter((m) => m.isActive) : parsed),
    [parsed, filter]
  );

  return (
    <Card
      padding="none"
      data-guide="medications-card"
      className="flex flex-col overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/60 bg-white/35 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#0F6B54]">
            <Pill className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900">
            Current Medications
          </h2>
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            {parsed.length}
          </span>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-white/80 bg-white/60 p-0.5">
          {(["all", "active"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={cn(
                "rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition cursor-pointer",
                filter === tab
                  ? "bg-[#0F6B54] text-white shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="p-4">
          <Alert
            title="Failed to load medications"
            message={error}
            onRetry={onRetry}
          />
        </div>
      ) : null}

      {!error && isLoading ? (
        <div className="space-y-2 p-5" aria-busy="true">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 animate-pulse rounded-xl bg-white/60"
            />
          ))}
        </div>
      ) : null}

      {!error && !isLoading && displayed.length === 0 ? (
        <div className="px-6 py-10 text-center text-xs text-slate-500">
          {filter === "active"
            ? "No active medications recorded."
            : "No medication requests recorded."}
        </div>
      ) : null}

      {!error && !isLoading && displayed.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/50">
            <thead>
              <tr className="bg-white/35 text-left text-[11px] font-medium text-slate-500">
                <th scope="col" className="px-5 py-2.5">
                  Medication
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Authored
                </th>
                <th scope="col" className="px-5 py-2.5 text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50">
              {displayed.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-white/60"
                >
                  <td className="px-5 py-3">
                    <p className="text-xs font-semibold text-slate-900">
                      {item.name}
                    </p>
                    {item.dosageText ? (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.dosageText}
                      </p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {item.authoredDate}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <Badge
                      color={getMedicationBadgeColor(item.status)}
                      className="capitalize"
                    >
                      {item.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </Card>
  );
}
