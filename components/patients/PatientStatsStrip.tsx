"use client";

import { useSyncExternalStore } from "react";
import { Activity, Calendar, UserCheck, Users } from "lucide-react";
import {
  differenceInDays,
  differenceInYears,
  isValid,
  parseISO,
  startOfDay,
} from "date-fns";
import type { Patient } from "@/app/types/fhir";

const emptySubscribe = () => () => {};

interface PatientStatsStripProps {
  patients: Patient[];
  isLoading?: boolean;
}

export function PatientStatsStrip({
  patients,
  isLoading = false,
}: PatientStatsStripProps) {
  const clientTodayMs = useSyncExternalStore(
    emptySubscribe,
    () => startOfDay(new Date()).getTime(),
    () => 0
  );

  const totalCount = patients.length;
  const activeCount = patients.filter((p) => p.active !== false).length;
  const activePercent =
    totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;

  const now = clientTodayMs > 0 ? new Date(clientTodayMs) : null;

  const validAges = now
    ? patients
        .map((p) => {
          if (!p.birthDate) return null;
          const parsed = parseISO(p.birthDate);
          if (!isValid(parsed)) return null;
          const years = differenceInYears(now, parsed);
          return years >= 0 ? years : null;
        })
        .filter((age): age is number => age !== null)
    : [];

  const avgAge =
    validAges.length > 0
      ? Math.round(validAges.reduce((sum, age) => sum + age, 0) / validAges.length)
      : null;

  const recentlyUpdatedCount = now
    ? patients.filter((p) => {
        const updated = p.meta?.lastUpdated;
        if (!updated) return false;
        const parsed = parseISO(updated);
        if (!isValid(parsed)) return false;
        return differenceInDays(now, parsed) <= 30;
      }).length
    : 0;

  return (
    <section
      aria-label="Patient directory statistics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1. Total Patients */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-500">
          <Users className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Total Patients
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-16 animate-pulse rounded bg-slate-200" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {totalCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-emerald-600">
                +{activeCount} active
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Active Records */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-50 text-violet-600">
          <UserCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Active Records
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-16 animate-pulse rounded bg-slate-200" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {activeCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-emerald-600">
                {activePercent}% of total
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Average Age */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0F6B54]">
          <Activity className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Average Age
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-16 animate-pulse rounded bg-slate-200" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {avgAge !== null ? `${avgAge} yrs` : "—"}
              </span>
              <span className="text-[11px] font-medium text-slate-400">
                {validAges.length > 0 ? `${validAges.length} with DOB` : "no DOB"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4. Updated Recently */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
          <Calendar className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Updated Recently
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-16 animate-pulse rounded bg-slate-200" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {recentlyUpdatedCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-emerald-600">
                last 30d
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
