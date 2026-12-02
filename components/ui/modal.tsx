"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  children,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2E26]/20 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-white/90 bg-white/80 shadow-[0_24px_60px_rgba(15,107,84,0.14)] ring-1 ring-inset ring-white/70 backdrop-blur-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E5EFEA]/80 px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            {icon ? (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-100/80 bg-emerald-50 text-[#0F6B54]">
                {icon}
              </span>
            ) : null}
            <div>
              <h2
                id="modal-title"
                className="text-base font-bold tracking-tight text-slate-900"
              >
                {title}
              </h2>
              {description ? (
                <p className="mt-0.5 text-xs text-slate-500">{description}</p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white/70 text-slate-500 transition hover:bg-white hover:text-slate-800 cursor-pointer"
          >
            <X className="h-[15px] w-[15px]" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
}
