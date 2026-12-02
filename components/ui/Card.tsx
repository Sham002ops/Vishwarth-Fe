import type { HTMLAttributes } from "react";
import { cn } from "@/app/lib/utils";

type CardPadding = "none" | "sm" | "md" | "lg";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
}

const paddingClasses: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
};

export function Card({
  className,
  padding = "md",
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-slate-300/90 bg-white/85 shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl",
        paddingClasses[padding],
        className
      )}
      {...props}
    />
  );
}
