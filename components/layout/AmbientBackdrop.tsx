"use client";

import { useEffect, useRef } from "react";

export function AmbientBackdrop() {
  const cursorOrbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;

    if (prefersReducedMotion || !hasFinePointer) {
      return;
    }

    let rafId: number | null = null;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.4;
    let currentX = targetX;
    let currentY = targetY;

    function updatePosition() {
      currentX += (targetX - currentX) * 0.08;
      currentY += (targetY - currentY) * 0.08;

      if (cursorOrbRef.current) {
        cursorOrbRef.current.style.transform = `translate3d(${currentX - 140}px, ${currentY - 140}px, 0)`;
      }

      if (
        Math.abs(targetX - currentX) > 0.5 ||
        Math.abs(targetY - currentY) > 0.5
      ) {
        rafId = window.requestAnimationFrame(updatePosition);
      } else {
        rafId = null;
      }
    }

    function handlePointerMove(event: PointerEvent) {
      targetX = event.clientX;
      targetY = event.clientY;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    }

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-[#D6E2DD] via-[#DFE8E4] to-[#CEDAD6]"
    >
      {/* 1. Top-Left Mint/Emerald Orb */}
      <div className="animate-orb-a absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-emerald-400/20 opacity-60 blur-[95px]" />

      {/* 2. Center-Left Sky Blue Orb */}
      <div className="animate-orb-b absolute left-[18%] top-[36%] h-[360px] w-[360px] rounded-full bg-sky-400/20 opacity-60 blur-[90px]" />

      {/* 3. Top-Right Warm Peach/Coral Orb */}
      <div className="animate-orb-c absolute -right-16 -top-12 h-[340px] w-[340px] rounded-full bg-orange-300/20 opacity-60 blur-[90px]" />

      {/* 4. Bottom-Right Soft Teal Orb */}
      <div
        className="animate-orb-a absolute -bottom-24 right-[10%] h-[380px] w-[380px] rounded-full bg-teal-400/20 opacity-60 blur-[95px]"
        style={{ animationDelay: "-10s" }}
      />

      {/* 5. Subtle Cursor-Reactive Glow */}
      <div
        ref={cursorOrbRef}
        className="absolute left-0 top-0 hidden h-[280px] w-[280px] rounded-full bg-emerald-300/20 opacity-60 blur-[85px] md:block"
        style={{ transform: "translate3d(40vw, 30vh, 0)" }}
      />
    </div>
  );
}
