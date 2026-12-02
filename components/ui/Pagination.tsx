"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/app/lib/utils";

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0 || totalPages <= 1) {
    return null;
  }

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  const pages = Array.from({ length: totalPages }, (_, idx) => idx + 1);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-300/90 bg-white/85 px-4 py-2.5 text-xs shadow-[0_2px_10px_rgba(15,23,42,0.05)] backdrop-blur-xl sm:flex-row",
        className
      )}
    >
      <p className="text-slate-600">
        Showing{" "}
        <span className="font-semibold text-slate-900">
          {startItem}–{endItem}
        </span>{" "}
        of{" "}
        <span className="font-semibold text-slate-900">
          {totalItems.toLocaleString()}
        </span>
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-white/80 bg-white/75 px-3 text-xs font-medium text-slate-700 transition hover:bg-white disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>

        {pages.map((page) => {
          const isActive = page === safePage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex h-8 min-w-[32px] items-center justify-center rounded-full px-2 text-xs font-semibold transition cursor-pointer",
                isActive
                  ? "bg-[#0F6B54] text-white shadow-xs"
                  : "border border-white/80 bg-white/70 text-slate-700 hover:bg-white"
              )}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-white/80 bg-white/75 px-3 text-xs font-medium text-slate-700 transition hover:bg-white disabled:pointer-events-none disabled:opacity-45 cursor-pointer"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
