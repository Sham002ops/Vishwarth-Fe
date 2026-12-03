interface VishwarthLogoProps {
  className?: string;
}

export function VishwarthLogo({ className = "h-8 w-8" }: VishwarthLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id="vishwarth-logo-grad"
          x1="0"
          y1="0"
          x2="32"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#0F6B54" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#vishwarth-logo-grad)" />
      <path
        d="M6.5 11.5L11.5 21.5L15 13.5L17.5 18L20.5 11.5H25.5"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
