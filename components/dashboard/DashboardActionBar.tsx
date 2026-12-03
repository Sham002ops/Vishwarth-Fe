"use client";

import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";

interface DashboardActionBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onRegisterClick: () => void;
}

export function DashboardActionBar({
  searchQuery,
  onSearchChange,
  onRegisterClick,
}: DashboardActionBarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <SearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder="Search patients by name (e.g., Mauro, Braun)..."
        ariaLabel="Search patients by name"
        className="flex-1"
      />
      <Button
        variant="primary"
        onClick={onRegisterClick}
        data-guide="register-patient-btn"
        leftIcon={<UserPlus className="h-[15px] w-[15px]" />}
        className="h-10 shrink-0 whitespace-nowrap rounded-full bg-[#0F6B54] px-4 text-xs font-semibold shadow-[0_6px_20px_rgba(15,107,84,0.22)] hover:bg-[#0B5341]"
      >
        Register New Patient
      </Button>
    </div>
  );
}
