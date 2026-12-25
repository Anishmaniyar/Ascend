"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  XIcon,
} from "@/components/ui/icons";
import {
  PracticeProvider,
  usePracticeSession,
} from "@/context/PracticeContext";
import { formatTime } from "@/lib/practiceSession";
import {
  getSession,
  submitAttempt,
  completeSession,
} from "@/lib/api/practice";
import { refreshCurrentUser } from "@/lib/auth/useCurrentUser";

function FlagIcon({ className, filled }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
      <line x1="4" y1="22" x2="4" y2="15" />
    </svg>
  );
}

const DIFF_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };
const diffLabel = (d) => DIFF_LABEL[d] || d;

function SessionHeader({ showExitConfirm, setShowExitConfirm }) {
  const { meta, currentIndex, total, answeredCount, elapsedSeconds, mode } =
    usePracticeSession();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-mist bg-ascend-bg/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1080px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-surface-soft hover:text-ink"
              aria-label="Exit session"
            >
              <XIcon className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate font-sans text-[13px] font-medium leading-tight text-ink">
                {meta?.sheetName ?? "Practice Session"}
              </h1>
              <p className="truncate text-[11px] leading-tight text-muted-foreground">
                {meta?.subtopicName}
                {meta?.topicName ? ` · ${meta.topicName}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="flex items-baseline gap-1 font-sans text-[13px] tabular-nums">
              <span className="font-medium text-ink">{currentIndex + 1}</span>
              <span className="text-faint">/</span>
              <span className="text-muted-foreground">{total}</span>
            </div>
            {mode === "TEST" && (
              <span className="flex items-center gap-1.5 rounded-full border border-mist px-2.5 py-1 text-[11px] tabular-nums text-muted-foreground">
                <ClockIcon className="h-3 w-3" />
                {formatTime(elapsedSeconds)}
              </span>
            )}
            <span className="hidden text-[11px] tabular-nums text-muted-foreground sm:inline">
              {answeredCount} answered
            </span>
          </div>
        </div>
      </header>

      {showExitConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/25 px-4 backdrop-blur-[2px]">
          <div className="bevel-panel pop-in w-full max-w-sm rounded-2xl p-6">
            <h2 className="font-sans text-[17px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              Exit practice session?
            </h2>
            <p className="mt-2 text-[13px] leading-[1.6] text-muted-foreground">
              Your progress is saved. You can resume this session later from
              your dashboard.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                className="btn-cta-secondary flex-1"
                onClick={() => setShowExitConfirm(false)}
              >
                Keep going
              </button>
              <Link href="/topics" className="btn-cta-primary flex-1">
                Exit
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function QuestionDisplay() {
  const {
    currentQuestion,
    currentAnswer,
    currentMarked,
    isLocked,
    selectOption,
    toggleMark,
    clearAnswer,
    goNext,
    goPrev,
    currentIndex,
    total,
    submit,
  } = usePracticeSession();

  if (!currentQuestion) return null;

  const opts = currentQuestion.options || [];
  const optionLabels = ["A", "B", "C", "D"];
  const isLast = currentIndex === total - 1;
  const hasAnswer = currentAnswer !== undefined && currentAnswer !== null;
  const locked = isLocked(currentQuestion.id);

  return (
    <div className="min-w-0 flex-1">
      {/* Question card — keyed by id so each question pops in */}
      <div
        key={currentQuestion.id}
        className="pop-in rounded-2xl border border-mist bg-surface p-6 sm:p-8"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="font-sans text-[11px] tabular-nums text-faint">
              Q{String(currentIndex + 1).padStart(2, "0")}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {diffLabel(currentQuestion.difficulty)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => toggleMark(currentQuestion.id)}
            className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
              currentMarked
                ? "bg-surface-soft font-medium text-ink"
                : "text-muted-foreground hover:bg-surface-soft hover:text-ink"
            }`}
            aria-label={currentMarked ? "Unmark for review" : "Mark for review"}
          >
            <FlagIcon className="h-3 w-3" filled={currentMarked} />
            {currentMarked ? "Marked" : "Mark for review"}
          </button>
        </div>

        <p className="mt-5 text-[16px] leading-[1.65] text-ink sm:text-[17px]">
          {currentQuestion.title}
        </p>

        {opts.length > 0 && (
          <div className="mt-7 space-y-2.5">
            {opts.map((option, i) => {
              const isSelected = currentAnswer === i;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => selectOption(currentQuestion.id, i)}
                  disabled={locked}
                  style={{ animationDelay: `${Math.min(i, 3) * 45}ms` }}
                  className={`pop-in group flex w-full items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 disabled:cursor-default ${
                    isSelected
                      ? "border-ink bg-surface-soft"
                      : "border-mist bg-surface hover:border-mist-strong hover:bg-surface-soft/50"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-sans text-[11px] transition-colors ${
                      isSelected
                        ? "bg-ink text-white"
                        : "bg-surface-soft text-muted-foreground group-hover:text-ink"
                    }`}
                  >
                    {optionLabels[i]}
                  </span>
                  <span className="flex-1 text-[14px] leading-[1.5] text-ink">
                    {option.text}
                  </span>
                  {isSelected && (
                    <CheckIcon className="h-4 w-4 shrink-0 text-ink" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 min-h-[20px]">
          {locked ? (
            <p className="text-[11px] text-success">Answer recorded</p>
          ) : (
            hasAnswer && (
              <button
                type="button"
                onClick={() => clearAnswer(currentQuestion.id)}
                className="text-[11px] text-muted-foreground transition-colors hover:text-ink"
              >
                Clear selection
              </button>
            )
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          className="btn-cta-secondary disabled:cursor-not-allowed disabled:opacity-30"
          onClick={goPrev}
          disabled={currentIndex === 0}
        >
          <ArrowLeftIcon className="h-3.5 w-3.5" />
          Previous
        </button>

        {isLast ? (
          <button
            type="button"
            className="btn-cta-primary"
            onClick={() => submit().catch(() => {})}
          >
            Submit session
            <CheckIcon className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button type="button" className="btn-cta-primary" onClick={goNext}>
            Next
            <ArrowRightIcon className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function QuestionNavigator() {
  const {
    questions,
    currentIndex,
    answers,
    marks,
    goTo,
    answeredCount,
    markedCount,
    total,
    progress,
    submit,
    mode,
    elapsedSeconds,
  } = usePracticeSession();

  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const remaining = total - answeredCount;

  return (
    <div className="w-full shrink-0 lg:sticky lg:top-20 lg:w-[268px]">
      {/* Progress */}
      <div className="border-b border-mist pb-5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="text-muted-foreground">Session progress</span>
          <span className="font-sans tabular-nums text-ink">{progress}%</span>
        </div>
        <div className="mt-2.5 h-[3px] w-full overflow-hidden rounded-full bg-surface-soft">
          <div
            className="h-full rounded-full bg-ink transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="font-sans text-[15px] font-medium tabular-nums leading-none text-ink">
              {answeredCount}
            </p>
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
              Answered
            </p>
          </div>
          <div>
            <p className="font-sans text-[15px] font-medium tabular-nums leading-none text-ink">
              {remaining}
            </p>
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
              Remaining
            </p>
          </div>
          <div>
            <p className="font-sans text-[15px] font-medium tabular-nums leading-none text-ink">
              {markedCount}
            </p>
            <p className="mt-1.5 text-[10px] uppercase tracking-[0.06em] text-muted-foreground">
              Marked
            </p>
          </div>
        </div>
      </div>

      {/* Question grid */}
      <div className="mt-5">
        <p className="text-[10px] uppercase tracking-[0.08em] text-faint">Questions</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {questions.map((q, i) => {
            const isAnswered = answers[q.id] !== undefined && answers[q.id] !== null;
            const isMarked = marks[q.id];
            const isCurrent = i === currentIndex;

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => goTo(i)}
                className={`relative flex h-8 w-full items-center justify-center rounded-lg font-sans text-[11px] tabular-nums transition-all duration-150 ${
                  isCurrent
                    ? "bg-ink text-white"
                    : isAnswered
                      ? "bg-surface-soft font-medium text-ink"
                      : "border border-mist text-muted-foreground hover:border-mist-strong hover:text-ink"
                }`}
                aria-label={`Question ${i + 1}${isAnswered ? " (answered)" : ""}${isMarked ? " (marked)" : ""}`}
              >
                {i + 1}
                {isMarked && (
                  <span
                    className={`absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full ${
                      isCurrent ? "bg-white/80" : "bg-ink"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-ink" /> Current
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-surface-soft ring-1 ring-mist" /> Answered
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm border border-mist" /> Unanswered
          </span>
        </div>
      </div>

      {/* Submit */}
      <div className="mt-6">
        <button
          type="button"
          className="btn-cta-primary w-full"
          onClick={() => setShowConfirmSubmit(true)}
        >
          Submit session
          <CheckIcon className="h-3.5 w-3.5" />
        </button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">
          {remaining} question{remaining !== 1 ? "s" : ""} remaining
        </p>
      </div>

      {showConfirmSubmit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/25 px-4 backdrop-blur-[2px]">
          <div className="bevel-panel pop-in w-full max-w-sm rounded-2xl p-6">
            <h2 className="font-sans text-[17px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              Submit practice session?
            </h2>
            <div className="mt-3 space-y-1.5">
              <p className="text-[13px] leading-[1.6] text-muted-foreground">
                You answered{" "}
                <span className="font-medium text-ink">{answeredCount}</span> of{" "}
                <span className="font-medium text-ink">{total}</span> questions.
              </p>
              {remaining > 0 && (
                <p className="text-[13px] leading-[1.6] text-danger">
                  {remaining} question{remaining !== 1 ? "s" : ""} will be marked
                  unanswered.
                </p>
              )}
              {mode === "TEST" && (
                <p className="text-[13px] leading-[1.6] text-muted-foreground">
                  Time taken:{" "}
                  <span className="font-medium text-ink">{formatTime(elapsedSeconds)}</span>
                </p>
              )}
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                className="btn-cta-secondary flex-1"
                onClick={() => setShowConfirmSubmit(false)}
              >
                Go back
              </button>
              <button
                type="button"
                className="btn-cta-primary flex-1"
                onClick={() => {
                  submit()
                    .then(() => setShowConfirmSubmit(false))
                    .catch(() => {});
                }}
              >
                Confirm submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PracticeSessionInner({ apiError }) {
  const router = useRouter();
  const { isSubmitted, sessionId } = usePracticeSession();
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  useEffect(() => {
    if (isSubmitted) {
      router.push(`/practice/session/result?sessionId=${sessionId}`);
    }
  }, [isSubmitted, router, sessionId]);

  return (
    <div className="min-h-screen bg-ascend-bg">
      <SessionHeader
        showExitConfirm={showExitConfirm}
        setShowExitConfirm={setShowExitConfirm}
      />

      {apiError && (
        <div className="mx-auto max-w-[1080px] px-4 pt-4 sm:px-6">
          <div className="rounded-xl border border-danger/30 bg-surface px-4 py-2.5 text-[12px] text-danger">
            {apiError}
          </div>
        </div>
      )}

      <div className="mx-auto max-w-[1080px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <QuestionDisplay />
          <QuestionNavigator />
        </div>
      </div>
    </div>
  );
}

export default function PracticeSessionPage() {
  const router = useRouter();
  const { sessionId } = useSearchParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    if (!sessionId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const data = await getSession(sessionId);
        if (cancelled) return;
        if (data.completed) {
          router.replace(`/practice/session/result?sessionId=${sessionId}`);
          return;
        }
        setSession(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [sessionId, router]);

  const handleAnswer = useCallback(
    (questionId, optionId) => submitAttempt(sessionId, questionId, optionId),
    [sessionId],
  );

  const handleSubmit = useCallback(async () => {
    await completeSession(sessionId);
    refreshCurrentUser().catch(() => {});
    router.push(`/practice/session/result?sessionId=${sessionId}`);
  }, [sessionId, router]);

  const handleError = useCallback((err) => {
    setApiError(err?.message || "Something went wrong. Please try again.");
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-ascend-bg">
        <p className="mx-auto max-w-[1080px] px-6 py-16 text-center text-13 text-muted-foreground">
          Loading session…
        </p>
      </div>
    );
  }

  if (!sessionId || error || !session) {
    return (
      <div className="min-h-screen bg-ascend-bg">
        <div className="mx-auto max-w-[1080px] px-6 py-24 text-center">
          <p className="text-13 text-muted-foreground">
            {error ? `Couldn't load this session: ${error}` : "No active session."}
          </p>
          <Link
            href="/topics"
            className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-ink underline underline-offset-2"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Browse topics
          </Link>
        </div>
      </div>
    );
  }

  if (session.questions.length === 0) {
    return (
      <div className="min-h-screen bg-ascend-bg">
        <div className="mx-auto max-w-[1080px] px-6 py-24 text-center">
          <p className="text-13 text-muted-foreground">This session has no questions.</p>
          <Link
            href="/topics"
            className="mt-4 inline-flex items-center gap-1.5 text-[12px] text-ink underline underline-offset-2"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Browse topics
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PracticeProvider
      sessionId={session.id}
      questions={session.questions}
      initialAnswers={(() => {
        const m = {};
        for (const a of session.attempts || []) {
          const q = session.questions.find((x) => x.id === a.questionId);
          if (!q) continue;
          const idx = q.options.findIndex((o) => o.id === a.selectedOptionId);
          if (idx >= 0) m[a.questionId] = idx;
        }
        return m;
      })()}
      initialLocked={(() => {
        const m = {};
        for (const a of session.attempts || []) m[a.questionId] = true;
        return m;
      })()}
      meta={{
        sheetName: session.sheet
          ? `${session.sheet.title} — ${session.sheet.companyName}`
          : `${session.subtopic.title} Practice`,
        topicName: session.subtopic.topic?.title || "",
        subtopicName: session.subtopic.title,
        difficulty: undefined,
        mode: session.mode,
      }}
      onAnswer={handleAnswer}
      onSubmit={handleSubmit}
      onError={handleError}
    >
      <PracticeSessionInner apiError={apiError} />
    </PracticeProvider>
  );
}

function useSearchParams() {
  const [params, setParams] = useState({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams(window.location.search);
    const obj = {};
    for (const [k, v] of sp.entries()) {
      obj[k] = v;
    }
    setParams(obj);
  }, []);

  return params;
}
