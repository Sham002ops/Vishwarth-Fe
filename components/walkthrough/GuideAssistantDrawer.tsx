"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Compass,
  Play,
  Plus,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { formatPractitionerName } from "@/app/lib/utils";
import {
  WALKTHROUGH_REGISTRY,
  getWalkthroughById,
} from "@/app/lib/walkthroughs/registry";
import type { WalkthroughDefinition } from "@/app/lib/walkthroughs/types";
import { usePractitioner } from "@/components/providers/PractitionerProvider";
import { useWalkthrough } from "@/components/walkthrough/WalkthroughProvider";

interface GuideMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  intent?: "walkthrough" | "answer" | "out_of_scope";
  walkthroughId?: string | null;
}

const QUICK_PROMPTS = [
  "Register a patient",
  "Approve requests",
  "Review vitals",
  "Weekly schedule",
];

const CATEGORY_LABELS: Record<WalkthroughDefinition["category"], string> = {
  "patient-management": "Patient Management",
  "clinical-review": "Clinical Review",
  scheduling: "Scheduling",
};

const emptySubscribe = () => () => {};

function getTimeOfDayByHour(hour: number): string {
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

export function GuideAssistantDrawer() {
  const { activePractitioner } = usePractitioner();
  const {
    isDrawerOpen,
    closeDrawer,
    draftQuery,
    setDraftQuery,
    startWalkthrough,
  } = useWalkthrough();

  const [messages, setMessages] = useState<GuideMessage[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const feedEndRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);

  const timeOfDay = useSyncExternalStore(
    emptySubscribe,
    () => getTimeOfDayByHour(new Date().getHours()),
    () => "day"
  );

  // Body scroll lock + Escape close + auto-focus input
  useEffect(() => {
    if (!isDrawerOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDrawer();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  // Auto-scroll to bottom when messages or loading state changes
  useEffect(() => {
    if (!isDrawerOpen) return;
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isAsking, isDrawerOpen]);

  const practitionerName = activePractitioner
    ? formatPractitionerName(activePractitioner)
    : "Doctor";

  function nextMsgId(prefix: string): string {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  }

  async function submitQuestion(rawQuestion: string) {
    const question = rawQuestion.trim();
    if (!question || isAsking) return;

    const userMsg: GuideMessage = {
      id: nextMsgId("user"),
      role: "user",
      content: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraftQuery("");
    setIsAsking(true);

    try {
      const currentRoute =
        typeof window !== "undefined" ? window.location.pathname : "/";

      const response = await fetch("/api/guide/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, currentRoute }),
      });

      const payload = (await response.json()) as {
        intent?: "walkthrough" | "answer" | "out_of_scope";
        reply?: string;
        walkthroughId?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.intent || !payload.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: nextMsgId("assistant-err"),
            role: "assistant",
            intent: "answer",
            content:
              payload.error ??
              "I couldn't reach the workflow assistant right now. You can still launch any guide manually below.",
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("assistant"),
          role: "assistant",
          intent: payload.intent,
          content: payload.reply!,
          walkthroughId: payload.walkthroughId ?? null,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("assistant-net"),
          role: "assistant",
          intent: "answer",
          content:
            "Network error while searching workflows. Please try again.",
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  }

  function handleFormSubmit(event: FormEvent) {
    event.preventDefault();
    void submitQuestion(draftQuery);
  }

  function handleLaunchWalkthrough(walkthroughId: string) {
    closeDrawer();
    window.setTimeout(() => {
      startWalkthrough(walkthroughId);
    }, 150);
  }

  function handleNewChat() {
    setMessages([]);
    setDraftQuery("");
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 30);
  }

  if (!isDrawerOpen) {
    return null;
  }

  return (
    <>
      {/* Full-Screen Blurred + Light Dim Backdrop */}
      <div
        aria-hidden="true"
        onClick={closeDrawer}
        className="fixed inset-0 z-50 bg-slate-900/18 backdrop-blur-md transition-all duration-200"
      />

      {/* Floating Right-Side AI Guide Drawer */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Vishwarth Guide AI Assistant"
        className="vishwarth-drawer-in fixed top-3 right-3 bottom-3 z-[55] flex w-[calc(100vw-24px)] max-w-[430px] flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 shadow-[0_24px_70px_rgba(15,23,42,0.18)] backdrop-blur-2xl"
      >
        {/* 1. Drawer Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/80 px-4 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-[#0F6B54] to-teal-700 text-white shadow-[0_2px_10px_rgba(15,107,84,0.3)]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900">
                Vishwarth Guide
              </h2>
              <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Connected to workflow library · Zero-PHI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewChat}
              title="New chat"
              aria-label="Start new guide chat"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={closeDrawer}
              title="Close (Esc)"
              aria-label="Close Vishwarth Guide"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 2. Conversational Message Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {/* Initial Greeting Message */}
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-[#0F6B54] to-teal-700 text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-2xl rounded-tl-sm border border-slate-200/80 bg-slate-50/90 px-3.5 py-2.5 text-sm leading-relaxed text-slate-700">
              Good {timeOfDay}, {practitionerName}. Ask me how to navigate
              Vishwarth or pick a clinical walkthrough below.
            </div>
          </div>

          {/* Initial Browse All Workflows Strip when no messages sent */}
          {messages.length === 0 ? (
            <div className="space-y-2 pt-1">
              <p className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Available Walkthroughs ({WALKTHROUGH_REGISTRY.length})
              </p>
              <div className="space-y-1.5">
                {WALKTHROUGH_REGISTRY.map((guide) => (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => handleLaunchWalkthrough(guide.id)}
                    className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2.5 text-left shadow-2xs transition hover:border-[#0F6B54]/45 hover:bg-emerald-50/50 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#0F6B54]">
                        <Play className="h-3 w-3 fill-current" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {guide.title}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {CATEGORY_LABELS[guide.category]} · {guide.steps.length}{" "}
                          steps
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Conversation Messages */}
          {messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div
                  key={msg.id}
                  className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-slate-900 px-4 py-2.5 text-sm text-white shadow-xs"
                >
                  {msg.content}
                </div>
              );
            }

            const matchedGuide =
              msg.intent === "walkthrough" && msg.walkthroughId
                ? getWalkthroughById(msg.walkthroughId)
                : undefined;

            return (
              <div key={msg.id} className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-[#0F6B54] to-teal-700 text-white">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>

                <div className="min-w-0 flex-1 space-y-2">
                  {msg.intent === "out_of_scope" ? (
                    <div className="flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <p>{msg.content}</p>
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-slate-700">
                      {msg.content}
                    </p>
                  )}

                  {/* Structured Interactive Walkthrough Card */}
                  {matchedGuide ? (
                    <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
                      <div className="flex items-start justify-between gap-2 border-b border-slate-100 bg-emerald-50/45 px-3.5 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0F6B54] text-white">
                            <Compass className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900">
                              {matchedGuide.title}
                            </p>
                            <p className="text-[11px] font-medium text-slate-500">
                              {CATEGORY_LABELS[matchedGuide.category]}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-[#0F6B54]">
                          {matchedGuide.steps.length} steps
                        </span>
                      </div>

                      {/* Step Preview List (first 3 steps) */}
                      <div className="space-y-1.5 px-3.5 py-2.5">
                        {matchedGuide.steps.slice(0, 3).map((step, idx) => (
                          <div
                            key={step.id}
                            className="flex items-center gap-2 text-xs text-slate-600"
                          >
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                              {idx + 1}
                            </span>
                            <span className="truncate">{step.title}</span>
                          </div>
                        ))}
                        {matchedGuide.steps.length > 3 ? (
                          <p className="pl-6 text-[11px] text-slate-400">
                            +{matchedGuide.steps.length - 3} more steps
                          </p>
                        ) : null}
                      </div>

                      <div className="px-3.5 pb-3.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleLaunchWalkthrough(matchedGuide.id)
                          }
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F6B54] py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700 cursor-pointer"
                        >
                          <span>Launch Spotlight Guide</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })}

          {/* Loading / Thinking Bubble */}
          {isAsking ? (
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 via-[#0F6B54] to-teal-700 text-white">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-600">
                <span className="flex items-center gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B54]" />
                  <span
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B54]"
                    style={{ animationDelay: "120ms" }}
                  />
                  <span
                    className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#0F6B54]"
                    style={{ animationDelay: "240ms" }}
                  />
                </span>
                <span>Searching workflows...</span>
              </div>
            </div>
          ) : null}

          <div ref={feedEndRef} />
        </div>

        {/* 3. Bottom Composer & Quick-Prompt Chips */}
        <div className="border-t border-slate-200/80 bg-slate-50/70 px-4 pt-3 pb-3">
          {/* Quick-Suggestion Chips Row */}
          <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isAsking}
                onClick={() => void submitQuestion(prompt)}
                className="shrink-0 rounded-full border border-slate-200/90 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition hover:border-[#0F6B54]/40 hover:bg-emerald-50 hover:text-[#0F6B54] disabled:opacity-50 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Pill Input Bar */}
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-2 rounded-full border border-slate-300/90 bg-white py-1.5 pl-4 pr-1.5 focus-within:border-[#0F6B54] focus-within:ring-2 focus-within:ring-[#0F6B54]/15"
          >
            <input
              ref={inputRef}
              type="text"
              value={draftQuery}
              onChange={(e) => setDraftQuery(e.target.value)}
              placeholder="Ask anything about Vishwarth workflows..."
              aria-label="Ask anything about Vishwarth workflows"
              disabled={isAsking}
              className="min-w-0 flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isAsking || draftQuery.trim().length < 2}
              aria-label="Send question"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F6B54] text-white transition hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Micro Disclaimer Footer */}
          <p className="mt-2 text-center text-[10px] text-slate-400">
            Vishwarth Guide assists with interface navigation only — clinical
            decisions always stay with you.
          </p>
        </div>
      </aside>
    </>
  );
}
