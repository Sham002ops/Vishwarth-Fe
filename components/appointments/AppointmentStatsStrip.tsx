import {
  Calendar,
  CalendarCheck,
  CalendarClock,
  CalendarPlus,
} from "lucide-react";
import type { Appointment } from "@/app/types/fhir";

interface AppointmentStatsStripProps {
  appointments: Appointment[];
  isLoading?: boolean;
}

export function AppointmentStatsStrip({
  appointments,
  isLoading = false,
}: AppointmentStatsStripProps) {
  const totalCount = appointments.length;
  const upcomingCount = appointments.filter((a) =>
    ["booked", "arrived", "checked-in"].includes(a.status)
  ).length;
  const pendingCount = appointments.filter((a) =>
    ["pending", "proposed", "waitlist"].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "fulfilled"
  ).length;

  return (
    <section
      aria-label="Appointment statistics"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* 1. Total Appointments */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0F6B54]">
          <Calendar className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Total Appointments
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-14 animate-pulse rounded bg-slate-200/80" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {totalCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-emerald-600">
                all records
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 2. Upcoming */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
          <CalendarClock className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Upcoming
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-14 animate-pulse rounded bg-slate-200/80" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {upcomingCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-sky-600">
                scheduled
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 3. Pending Requests */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-500">
          <CalendarPlus className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Pending Requests
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-14 animate-pulse rounded bg-slate-200/80" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {pendingCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-amber-600">
                awaiting review
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4. Completed */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600">
          <CalendarCheck className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-medium leading-tight text-slate-500">
            Completed
          </p>
          {isLoading ? (
            <div className="mt-1 h-5 w-14 animate-pulse rounded bg-slate-200/80" />
          ) : (
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-slate-900">
                {completedCount.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-teal-600">
                fulfilled
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
