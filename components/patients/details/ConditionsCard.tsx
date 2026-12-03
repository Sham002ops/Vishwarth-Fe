"use client";

import { useMemo, useState } from "react";
import { Stethoscope } from "lucide-react";
import { parseCondition } from "@/app/lib/fhir-clinical";
import { cn } from "@/app/lib/utils";
import type { Condition } from "@/app/types/fhir";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeColor } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

interface ConditionsCardProps {
  conditions: Condition[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getConditionBadgeColor(status: string): BadgeColor {
  if (status === "active" || status === "recurrence" || status === "relapse") {
    return "red";
  }
  if (status === "resolved" || status === "remission") {
    return "emerald";
  }
  if (status === "inactive") {
    return "neutral";
  }
  return "amber";
}

export function ConditionsCard({
  conditions,
  isLoading,
  error,
  onRetry,
}: ConditionsCardProps) {
  const [filter, setFilter] = useState<"all" | "active">("all");

  const parsed = useMemo(
    () => conditions.map((c, idx) => parseCondition(c, idx)),
    [conditions]
  );

  const displayed = useMemo(
    () => (filter === "active" ? parsed.filter((c) => c.isActive) : parsed),
    [parsed, filter]
  );

  return (
    <Card
      padding="none"
      data-guide="conditions-card"
      className="flex flex-col overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/60 bg-white/35 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
            <Stethoscope className="h-4 w-4" />
          </span>
          <h2 className="text-sm font-semibold text-slate-900">
            Conditions &amp; Diagnoses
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
            title="Failed to load conditions"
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
            ? "No active conditions recorded."
            : "No conditions or diagnoses recorded."}
        </div>
      ) : null}

      {!error && !isLoading && displayed.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200/50">
            <thead>
              <tr className="bg-white/35 text-left text-[11px] font-medium text-slate-500">
                <th scope="col" className="px-5 py-2.5">
                  Condition Name
                </th>
                <th scope="col" className="px-4 py-2.5">
                  Onset Date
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
                  <td className="px-5 py-3 text-xs font-semibold text-slate-900">
                    {item.name}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                    {item.onsetDate}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <Badge
                      color={getConditionBadgeColor(item.clinicalStatus)}
                      className="capitalize"
                    >
                      {item.clinicalStatus}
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
