"use client";

import { useMemo, useSyncExternalStore } from "react";
import { differenceInYears, isValid, parseISO, startOfDay } from "date-fns";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { Patient } from "@/app/types/fhir";
import { Card } from "@/components/ui/Card";

interface PatientGenderOverviewCardProps {
  patients: Patient[];
  isLoading?: boolean;
}

interface GenderSlice {
  key: "female" | "male" | "other" | "unknown";
  name: string;
  value: number;
  pct: number;
  color: string;
  pillBg: string;
  pillText: string;
}

const emptySubscribe = () => () => {};

interface CustomPieTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: GenderSlice }>;
}

function CustomGenderTooltip({ active, payload }: CustomPieTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload;
  if (!slice) return null;

  return (
    <div className="rounded-xl border border-white/90 bg-white/90 px-3 py-1.5 text-xs shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: slice.color }}
        />
        <span className="font-semibold text-slate-900">
          {slice.name}: {slice.value} ({slice.pct}%)
        </span>
      </div>
    </div>
  );
}

export function PatientGenderOverviewCard({
  patients,
  isLoading = false,
}: PatientGenderOverviewCardProps) {
  const clientTodayMs = useSyncExternalStore(
    emptySubscribe,
    () => startOfDay(new Date()).getTime(),
    () => 0
  );

  const stats = useMemo(() => {
    const total = patients.length;
    let female = 0;
    let male = 0;
    let other = 0;
    let unknown = 0;
    let activeCount = 0;

    const ages: number[] = [];
    const now = clientTodayMs > 0 ? new Date(clientTodayMs) : null;

    for (const p of patients) {
      if (p.active !== false) activeCount += 1;
      if (p.gender === "female") female += 1;
      else if (p.gender === "male") male += 1;
      else if (p.gender === "other") other += 1;
      else unknown += 1;

      if (now && p.birthDate) {
        const parsed = parseISO(p.birthDate);
        if (isValid(parsed)) {
          const years = differenceInYears(now, parsed);
          if (years >= 0) ages.push(years);
        }
      }
    }

    const rawSlices: Omit<GenderSlice, "pct">[] = [
      {
        key: "female",
        name: "Female",
        value: female,
        color: "#EC4899",
        pillBg: "bg-pink-50 border-pink-200/80",
        pillText: "text-pink-700",
      },
      {
        key: "male",
        name: "Male",
        value: male,
        color: "#2563EB",
        pillBg: "bg-sky-50 border-sky-200/80",
        pillText: "text-sky-700",
      },
      {
        key: "other",
        name: "Other",
        value: other,
        color: "#8B5CF6",
        pillBg: "bg-violet-50 border-violet-200/80",
        pillText: "text-violet-700",
      },
      {
        key: "unknown",
        name: "Unknown",
        value: unknown,
        color: "#94A3B8",
        pillBg: "bg-slate-100 border-slate-200/80",
        pillText: "text-slate-600",
      },
    ];

    const slices: GenderSlice[] = rawSlices
      .filter((s) => s.value > 0)
      .map((s) => ({
        ...s,
        pct: total > 0 ? Math.round((s.value / total) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    const avgAge =
      ages.length > 0
        ? Math.round(ages.reduce((sum, a) => sum + a, 0) / ages.length)
        : null;
    const activePct = total > 0 ? Math.round((activeCount / total) * 100) : 0;

    return { total, slices, avgAge, activePct };
  }, [patients, clientTodayMs]);

  if (isLoading) {
    return (
      <Card padding="md" className="h-44 animate-pulse bg-white/45" />
    );
  }

  if (stats.total === 0) {
    return null;
  }

  const top = stats.slices[0];
  const second = stats.slices[1];

  return (
    <Card padding="md">
      <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[190px_minmax(0,1fr)]">
        {/* Left: Donut Chart */}
        <div className="relative mx-auto h-[160px] w-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={stats.slices}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={68}
                paddingAngle={4}
                cornerRadius={6}
                stroke="none"
              >
                {stats.slices.map((slice) => (
                  <Cell key={slice.key} fill={slice.color} />
                ))}
              </Pie>
              <Tooltip content={<CustomGenderTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xl font-bold leading-none text-slate-900">
              {stats.total}
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Patients
            </span>
          </div>
        </div>

        {/* Right: Dynamic Clinical Narrative + Legend */}
        <div className="space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Demographic Distribution
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Your directory currently tracks{" "}
              <strong className="font-semibold text-slate-900">
                {stats.total} {stats.total === 1 ? "patient" : "patients"}
              </strong>
              {top ? (
                <>
                  , led by{" "}
                  <strong className="font-semibold text-slate-900">
                    {top.name.toLowerCase()}
                  </strong>{" "}
                  patients at{" "}
                  <strong className="font-semibold text-slate-900">
                    {top.pct}% ({top.value})
                  </strong>
                </>
              ) : null}
              {second ? (
                <>
                  , followed by{" "}
                  <strong className="font-semibold text-slate-900">
                    {second.name.toLowerCase()}
                  </strong>{" "}
                  at{" "}
                  <strong className="font-semibold text-slate-900">
                    {second.pct}% ({second.value})
                  </strong>
                </>
              ) : null}
              .{" "}
              {stats.avgAge !== null ? (
                <>
                  The average patient age is{" "}
                  <strong className="font-semibold text-slate-900">
                    {stats.avgAge} years
                  </strong>
                  , with{" "}
                </>
              ) : (
                <>Currently </>
              )}
              <strong className="font-semibold text-slate-900">
                {stats.activePct}%
              </strong>{" "}
              marked active in FHIR.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stats.slices.map((slice) => (
              <span
                key={slice.key}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${slice.pillBg} ${slice.pillText}`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: slice.color }}
                />
                {slice.name}: {slice.value} ({slice.pct}%)
              </span>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
