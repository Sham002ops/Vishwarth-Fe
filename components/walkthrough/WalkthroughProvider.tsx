"use client";

import {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { driver, type Driver } from "driver.js";
import "driver.js/dist/driver.css";
import { getWalkthroughById } from "@/app/lib/walkthroughs/registry";
import type {
  WalkthroughDefinition,
  WalkthroughStep,
} from "@/app/lib/walkthroughs/types";

interface WalkthroughContextValue {
  activeWalkthrough: WalkthroughDefinition | null;
  currentStepIndex: number;
  isRunning: boolean;
  isDrawerOpen: boolean;
  draftQuery: string;
  setDraftQuery: (q: string) => void;
  openDrawer: (initialQuery?: string) => void;
  closeDrawer: () => void;
  startWalkthrough: (id: string) => void;
  stopWalkthrough: () => void;
}

const WalkthroughContext = createContext<WalkthroughContextValue | undefined>(
  undefined
);

function waitForElement(
  selector: string,
  timeoutMs = 5000
): Promise<HTMLElement | null> {
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLElement>(selector);
    if (existing) {
      resolve(existing);
      return;
    }

    let settled = false;
    const observer = new MutationObserver(() => {
      const found = document.querySelector<HTMLElement>(selector);
      if (found && !settled) {
        settled = true;
        observer.disconnect();
        clearTimeout(timer);
        resolve(found);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        observer.disconnect();
        resolve(null);
      }
    }, timeoutMs);
  });
}

function PathnameSync({
  pathnameRef,
}: {
  pathnameRef: React.RefObject<string>;
}) {
  const pathname = usePathname();

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname, pathnameRef]);

  return null;
}

export function WalkthroughProvider({ children }: { children: ReactNode }) {
  const router = useRouter();

  const [activeWalkthrough, setActiveWalkthrough] =
    useState<WalkthroughDefinition | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [draftQuery, setDraftQuery] = useState("");

  const openDrawer = useCallback((initialQuery?: string) => {
    if (typeof initialQuery === "string") {
      setDraftQuery(initialQuery);
    }
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  useEffect(() => {
    function handleGlobalShortcut(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key === "/") {
        event.preventDefault();
        setIsDrawerOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleGlobalShortcut);
    return () => window.removeEventListener("keydown", handleGlobalShortcut);
  }, []);

  const driverRef = useRef<Driver | null>(null);
  const stepCleanupRef = useRef<(() => void) | null>(null);
  const pathnameRef = useRef("/");
  const runStepRef = useRef<
    ((walkthrough: WalkthroughDefinition, index: number) => Promise<void>) | null
  >(null);

  const cleanupCurrentStep = useCallback(() => {
    if (stepCleanupRef.current) {
      stepCleanupRef.current();
      stepCleanupRef.current = null;
    }
    if (driverRef.current) {
      driverRef.current.destroy();
      driverRef.current = null;
    }
  }, []);

  const stopWalkthrough = useCallback(() => {
    cleanupCurrentStep();
    setActiveWalkthrough(null);
    setCurrentStepIndex(0);
  }, [cleanupCurrentStep]);

  const runStep = useCallback(
    async (walkthrough: WalkthroughDefinition, index: number) => {
      cleanupCurrentStep();

      if (index < 0 || index >= walkthrough.steps.length) {
        stopWalkthrough();
        return;
      }

      const step: WalkthroughStep = walkthrough.steps[index];
      setCurrentStepIndex(index);

      if (step.route && pathnameRef.current !== step.route) {
        router.push(step.route);
        // Allow Next.js navigation to begin before polling for DOM element
        await new Promise((r) => window.setTimeout(r, 120));
      }

      const targetEl = await waitForElement(step.selector, 6000);
      if (!targetEl) {
        stopWalkthrough();
        return;
      }

      const isLast = index === walkthrough.steps.length - 1;
      const showNextBtn = step.advanceOn === "next";

      const showButtons: Array<"next" | "previous" | "close"> = ["close"];
      if (index > 0) showButtons.push("previous");
      if (showNextBtn) showButtons.push("next");

      const drv = driver({
        animate: true,
        smoothScroll: true,
        allowClose: true,
        overlayColor: "#040D0B",
        overlayOpacity: 0.85,
        stagePadding: 6,
        stageRadius: 12,
        popoverOffset: 16,
        popoverClass: "vishwarth-guide",
        showProgress: true,
        progressText: `Step ${index + 1} of ${walkthrough.steps.length}`,
        nextBtnText: isLast ? "Finish" : "Next",
        prevBtnText: "← Back",
        doneBtnText: "Finish",
        onPopoverRender: (popover) => {
          if (showNextBtn && !isLast && popover.nextButton) {
            popover.nextButton.innerHTML =
              'Next <kbd class="vishwarth-kbd">Enter ↵</kbd>';
          }

          if (step.advanceOn === "click") {
            const hint = document.createElement("p");
            hint.className = "vishwarth-guide-hint";
            hint.textContent = "Click the highlighted element to continue";
            popover.description.insertAdjacentElement("afterend", hint);
          } else if (step.advanceOn === "submit") {
            const hint = document.createElement("p");
            hint.className = "vishwarth-guide-hint";
            hint.textContent = "Click Create Patient or press Enter to save";
            popover.description.insertAdjacentElement("afterend", hint);
          }
        },
        onDestroyed: () => {
          // Handled explicitly by step transitions or close click
        },
      });

      driverRef.current = drv;

      drv.highlight({
        element: targetEl,
        popover: {
          title: step.title,
          description: step.description,
          side: step.side ?? "bottom",
          align: step.align ?? "start",
          showButtons,
          onNextClick: () => {
            if (isLast) {
              stopWalkthrough();
            } else {
              void runStepRef.current?.(walkthrough, index + 1);
            }
          },
          onPrevClick: () => {
            if (index > 0) {
              void runStepRef.current?.(walkthrough, index - 1);
            }
          },
          onCloseClick: () => {
            stopWalkthrough();
          },
        },
      });

      const listeners: Array<() => void> = [];

      // Auto-focus active form control or submit button after 80ms
      const focusable = targetEl.matches(
        'input, select, textarea, button[type="submit"]'
      )
        ? targetEl
        : targetEl.querySelector<HTMLElement>(
            'input, select, textarea, button[type="submit"]'
          );

      if (focusable) {
        const focusTimer = window.setTimeout(() => {
          focusable.focus();
        }, 80);
        listeners.push(() => window.clearTimeout(focusTimer));
      }

      // Keyboard-first Enter / Shift+Enter navigation on form-entry steps
      if (step.advanceOn === "next") {
        const handleEnterNav = (e: KeyboardEvent) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          e.stopPropagation();

          if (e.shiftKey) {
            if (index > 0) {
              void runStepRef.current?.(walkthrough, index - 1);
            }
          } else if (isLast) {
            stopWalkthrough();
          } else {
            void runStepRef.current?.(walkthrough, index + 1);
          }
        };
        window.addEventListener("keydown", handleEnterNav, { capture: true });
        listeners.push(() =>
          window.removeEventListener("keydown", handleEnterNav, {
            capture: true,
          })
        );
      }

      if (step.advanceOn === "click") {
        const handleClick = () => {
          window.setTimeout(() => {
            void runStepRef.current?.(walkthrough, index + 1);
          }, 80);
        };
        targetEl.addEventListener("click", handleClick, { once: true });
        listeners.push(() =>
          targetEl.removeEventListener("click", handleClick)
        );
      } else if (step.advanceOn === "input") {
        const handleInput = () => {
          void runStepRef.current?.(walkthrough, index + 1);
        };
        targetEl.addEventListener("change", handleInput, { once: true });
        listeners.push(() =>
          targetEl.removeEventListener("change", handleInput)
        );
      } else if (step.advanceOn === "submit") {
        const handleSubmitComplete = () => {
          window.setTimeout(() => {
            stopWalkthrough();
          }, 150);
        };
        targetEl.addEventListener("click", handleSubmitComplete, {
          once: true,
        });
        listeners.push(() =>
          targetEl.removeEventListener("click", handleSubmitComplete)
        );

        const parentForm = targetEl.closest("form");
        if (parentForm) {
          parentForm.addEventListener("submit", handleSubmitComplete, {
            once: true,
          });
          listeners.push(() =>
            parentForm.removeEventListener("submit", handleSubmitComplete)
          );
        }
      }

      const handleEscape = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          stopWalkthrough();
        }
      };
      document.addEventListener("keydown", handleEscape);
      listeners.push(() =>
        document.removeEventListener("keydown", handleEscape)
      );

      stepCleanupRef.current = () => {
        for (const off of listeners) off();
      };
    },
    [cleanupCurrentStep, router, stopWalkthrough]
  );

  useEffect(() => {
    runStepRef.current = runStep;
  }, [runStep]);

  const startWalkthrough = useCallback(
    (id: string) => {
      const def = getWalkthroughById(id);
      if (!def) return;
      setActiveWalkthrough(def);
      void runStep(def, 0);
    },
    [runStep]
  );

  useEffect(() => {
    return () => {
      cleanupCurrentStep();
    };
  }, [cleanupCurrentStep]);

  return (
    <WalkthroughContext.Provider
      value={{
        activeWalkthrough,
        currentStepIndex,
        isRunning: Boolean(activeWalkthrough),
        isDrawerOpen,
        draftQuery,
        setDraftQuery,
        openDrawer,
        closeDrawer,
        startWalkthrough,
        stopWalkthrough,
      }}
    >
      <Suspense fallback={null}>
        <PathnameSync pathnameRef={pathnameRef} />
      </Suspense>
      {children}
    </WalkthroughContext.Provider>
  );
}

export function useWalkthrough(): WalkthroughContextValue {
  const ctx = useContext(WalkthroughContext);
  if (!ctx) {
    throw new Error(
      "useWalkthrough must be used within a WalkthroughProvider"
    );
  }
  return ctx;
}
