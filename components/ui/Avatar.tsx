import { cn } from "@/app/lib/utils";

export type AvatarVariant =
  | "emerald"
  | "blue"
  | "indigo"
  | "coral"
  | "amber"
  | "solid-emerald";

export type AvatarSize = "sm" | "md" | "lg";

export interface AvatarProps {
  initials: string;
  variant?: AvatarVariant;
  size?: AvatarSize;
  className?: string;
}

const variantClasses: Record<AvatarVariant, string> = {
  emerald: "bg-[#DDF3EC] text-[#0F6B54]",
  blue: "bg-[#E2EEFF] text-[#2563EB]",
  indigo: "bg-[#EAE6FF] text-[#5B46E5]",
  coral: "bg-[#FFE7E7] text-[#DC2626]",
  amber: "bg-[#FEF3D6] text-[#B45309]",
  "solid-emerald": "bg-[#0F6B54] text-white",
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-11 w-11 text-sm",
};

export function Avatar({
  initials,
  variant = "emerald",
  size = "md",
  className,
}: AvatarProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight select-none",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
    >
      {initials}
    </span>
  );
}
