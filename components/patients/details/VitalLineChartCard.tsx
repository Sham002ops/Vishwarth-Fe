"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { VitalChartPoint, VitalDefinition } from "@/app/lib/fhir-clinical";
import { Card } from "@/components/ui/Card";

interface VitalLineChartCardProps {
  definition: VitalDefinition;
  points: VitalChartPoint[];
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  payload?: VitalChartPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
}

function CustomVitalTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-xl border border-white/90 bg-white/90 px-3 py-2 text-xs shadow-lg backdrop-blur-md">
      <p className="font-medium text-slate-500">{point.fullDateTime}</p>
      <div className="mt-1 space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color ?? "#0F6B54" }}
            />
            <span className="font-semibold text-slate-900">
              {entry.name ? `${entry.name}: ` : ""}
              {entry.value} {point.unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function VitalLineChartCard({
  definition,
  points,
}: VitalLineChartCardProps) {
  const isBloodPressure = definition.key === "blood-pressure";
  const latestPoint = points.length > 0 ? points[points.length - 1] : null;

  let latestDisplay = "—";
  if (latestPoint) {
    if (isBloodPressure) {
      if (
        typeof latestPoint.systolic === "number" &&
        typeof latestPoint.diastolic === "number"
      ) {
        latestDisplay = `${latestPoint.systolic} / ${latestPoint.diastolic} ${latestPoint.unit}`;
      } else if (typeof latestPoint.systolic === "number") {
        latestDisplay = `${latestPoint.systolic} (Sys) ${latestPoint.unit}`;
      } else if (typeof latestPoint.diastolic === "number") {
        latestDisplay = `${latestPoint.diastolic} (Dia) ${latestPoint.unit}`;
      }
    } else if (typeof latestPoint.value === "number") {
      latestDisplay = `${latestPoint.value} ${latestPoint.unit}`;
    }
  }

  return (
    <Card padding="none" className="flex flex-col gap-2.5 p-3.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <h3 className="truncate text-xs font-semibold text-slate-900">
            {definition.label}
          </h3>
          {isBloodPressure ? (
            <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#EF5350]" />
                Sys
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
                Dia
              </span>
            </div>
          ) : null}
        </div>

        <p className="shrink-0 text-sm font-bold tracking-tight text-slate-900">
          {latestDisplay}
        </p>
      </div>

      {points.length === 0 ? (
        <div className="flex h-[130px] items-center justify-center rounded-xl border border-dashed border-slate-200/80 bg-white/40 text-[11px] font-medium text-slate-400">
          No readings recorded
        </div>
      ) : (
        <div className="h-[130px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={points}
              margin={{ top: 6, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#DCE8E2"
                vertical={false}
              />
              <XAxis
                dataKey="shortDate"
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#64748B" }}
                axisLine={false}
                tickLine={false}
                width={42}
                domain={["auto", "auto"]}
              />
              <Tooltip content={<CustomVitalTooltip />} />
              {isBloodPressure ? (
                <>
                  <Legend
                    wrapperStyle={{ fontSize: "11px", paddingTop: "4px" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="systolic"
                    name="Systolic"
                    stroke="#EF5350"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#EF5350" }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="diastolic"
                    name="Diastolic"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#2563EB" }}
                    activeDot={{ r: 5 }}
                    connectNulls
                  />
                </>
              ) : (
                <Line
                  type="monotone"
                  dataKey="value"
                  name={definition.label}
                  stroke={definition.color}
                  strokeWidth={2.25}
                  dot={{ r: 3, fill: definition.color }}
                  activeDot={{ r: 5 }}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
