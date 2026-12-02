import type { HTMLAttributes } from "react";
import { cn } from "@/app/lib/utils";

export type BadgeColor = "blue" | "red" | "amber" | "emerald" | "neutral";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  color?: BadgeColor;
}

const colorClasses: Record<BadgeColor, string> = {
  blue: "bg-sky-50 text-sky-700 border-sky-100",
  red: "bg-rose-50 text-rose-700 border-rose-100",
  amber: "bg-amber-50 text-amber-700 border-amber-100",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  neutral: "bg-slate-100 text-slate-600 border-slate-200/70",
};

export function Badge({
  color = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        colorClasses[color],
        className
      )}
      {...props}
    />
  );
}
