import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/app/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0F6B54] text-white hover:bg-[#0B5341] focus-visible:ring-[#0F6B54] shadow-xs",
  secondary:
    "border border-[#E5EFEA] bg-white text-slate-700 hover:bg-[#F4F9F7] focus-visible:ring-[#0F6B54]",
  outline:
    "border border-[#DCE8E2] bg-white text-slate-700 hover:bg-[#F4F9F7] focus-visible:ring-[#0F6B54]",
  ghost:
    "text-slate-600 hover:bg-[#E6F4F0]/70 hover:text-[#0F6B54] focus-visible:ring-[#0F6B54]",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-500",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3.5 text-xs gap-1.5",
  md: "h-10 px-5 text-sm gap-2",
  lg: "h-11 px-6 text-sm gap-2",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  leftIcon,
  rightIcon,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {leftIcon ? <span className="shrink-0">{leftIcon}</span> : null}
      {children}
      {rightIcon ? <span className="shrink-0">{rightIcon}</span> : null}
    </button>
  );
}
