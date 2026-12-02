import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/app/lib/utils";

export interface KpiStatCardProps {
  title: string;
  value: number | string;
  icon: ReactNode;
  iconBgClass: string;
  href: string;
  leftLabel: string;
  leftValue: number | string;
  rightLabel: string;
  rightValue: number | string;
  isLoading?: boolean;
}

export function KpiStatCard({
  title,
  value,
  icon,
  iconBgClass,
  href,
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
  isLoading = false,
}: KpiStatCardProps) {
  return (
    <Link
      href={href}
      aria-label={`View ${title}`}
      className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-300/90 bg-white/85 p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-400/80 hover:bg-white cursor-pointer"
    >
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              iconBgClass
            )}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold leading-tight tracking-tight text-slate-700">
              {title}
            </p>
            {isLoading ? (
              <div className="mt-0.5 h-5 w-12 animate-pulse rounded bg-slate-200/80" />
            ) : (
              <p className="mt-0.5 text-xl font-bold leading-tight tracking-tight text-slate-900">
                {typeof value === "number" ? value.toLocaleString() : value}
              </p>
            )}
          </div>
        </div>

        <span
          aria-hidden="true"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/80 bg-white/60 text-slate-600 backdrop-blur-md transition-colors group-hover:bg-white group-hover:text-[#0F6B54]"
        >
          <ArrowUpRight className="h-[11px] w-[11px]" />
        </span>
      </div>

      {/* Minimal Inline Breakdown Strip */}
      <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/90 pt-2.5 text-[11px]">
        <span className="text-slate-500">
          {leftLabel}{" "}
          <strong className="font-semibold text-slate-900">
            {isLoading ? "—" : leftValue}
          </strong>
        </span>
        <span className="text-slate-500">
          {rightLabel}{" "}
          <strong className="font-semibold text-slate-900">
            {isLoading ? "—" : rightValue}
          </strong>
        </span>
      </div>
    </Link>
  );
}
