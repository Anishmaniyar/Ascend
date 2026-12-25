"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, CheckIcon, XIcon } from "@/components/ui/icons";
import { getResults, getSession, startSession } from "@/lib/api/practice";

function formatDuration(ms) {
  if (ms == null || ms < 0) return "—";
  const totalSec = Math.round(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function PracticeSessionResultPage() {
  const router = useRouter();
  const [showReview, setShowReview] = useState(false);
  const [filterReview, setFilterReview] = useState("all");
  const [results, setResults] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [practicingAgain, setPracticingAgain] = useState(false);

  const [sessionId, setSessionId] = useState(null);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setSessionId(new URLSearchParams(window.location.search).get("sessionId"));
  }, []);

  const load = useCallback(async () => {
    if (!sessionId) return;
    setLoading(true);
    setError("");
    try {
      const [res, sess] = await Promise.all([
        getResults(sessionId),
        getSession(sessionId),
      ]);
      setResults(res);
      setSession(sess);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    if (sessionId) load();
    else setLoading(false);
  }, [sessionId, load]);

  const handlePracticeAgain = async () => {
    if (!session || practicingAgain) return;
    setPracticingAgain(true);
    try {
      const created = await startSession(
        session.sheetId
          ? { sheetId: session.sheetId, mode: session.mode }
          : { subtopicId: session.subtopic.id, mode: session.mode },
      );
      router.push(`/practice/session?sessionId=${created.id}`);
    } catch {
      setPracticingAgain(false);
    }
  };

  const backHref = !session
    ? "/topics"
    : session.sheetId
      ? `/sheets/${session.sheetId}`
      : `/topics`;

  const filteredReview = useMemo(() => {
    const review = results?.review || [];
    if (filterReview === "correct") return review.filter((r) => r.isCorrect);
    if (filterReview === "incorrect") return review.filter((r) => !r.isCorrect);
    if (filterReview === "unanswered") return [];
    return review;
  }, [results, filterReview]);

  if (loading) {
    return <p className="py-16 text-center text-13 text-muted-foreground">Loading results…</p>;
  }

  if (!sessionId || error || !results) {
    return (
      <div className="py-16 text-center">
        <p className="text-13 text-muted-foreground">
          {error ? `Couldn't load results: ${error}` : "No session results available."}
        </p>
        <div className="mt-4 flex items-center justify-center gap-4">
          <Link
            href="/topics"
            className="inline-flex items-center gap-1 text-[12px] text-ink underline underline-offset-2"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Browse topics
          </Link>
          {error && sessionId && (
            <button
              type="button"
              onClick={load}
              className="text-[12px] text-muted-foreground underline underline-offset-2 hover:text-ink"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const attempted = results.attempted ?? results.totalQuestion;
  const unanswered =
    (session?.questions.length || results.totalQuestion) - attempted;

  return (
    <div className="ui-enter">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-ink"
      >
        <ArrowLeftIcon className="h-3.5 w-3.5" />
        Back
      </Link>

      {/* Header */}
      <header className="mt-8 flex flex-col items-center text-center">
        <span className="pop-in flex h-12 w-12 items-center justify-center rounded-full bg-surface-soft text-ink">
          <CheckIcon className="h-5 w-5" />
        </span>
        <h1 className="pop-in pop-in-delay-1 mt-5 font-sans text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
          Session complete
        </h1>
        <p className="mt-1.5 text-[12px] text-muted-foreground">
          {results.subtopic} — {results.topic}
        </p>
      </header>

      {/* Score */}
      <div className="pop-in pop-in-delay-2 mx-auto mt-8 max-w-[560px] rounded-2xl border border-mist bg-surface px-6 py-8 text-center">
        <p className="text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
          Your score
        </p>
        <p className="mt-2 font-sans text-[40px] font-semibold leading-none tracking-[-0.03em] text-ink">
          {results.score}
          <span className="text-[20px] font-normal text-faint">/{results.totalQuestion}</span>
        </p>

        <div className="mt-7 grid grid-cols-2 gap-y-5 border-t border-mist pt-6 sm:grid-cols-4">
          <ResultStat value={results.correctAnswers} label="Correct" />
          <ResultStat value={results.wrongAnswers} label="Incorrect" />
          <ResultStat value={unanswered} label="Unanswered" />
          <ResultStat value={`${results.accuracy}%`} label="Accuracy" />
        </div>

        <div className="mt-6 border-t border-mist pt-5 text-[11px] text-muted-foreground">
          Time taken{" "}
          <span className="font-sans tabular-nums text-ink">
            {formatDuration(results.timeTaken)}
          </span>
          {results.completedAt && (
            <>
              <span className="mx-1.5 text-faint">·</span>
              {new Date(results.completedAt).toLocaleString()}
            </>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <button
          type="button"
          className="btn-cta-primary w-full sm:w-auto"
          onClick={handlePracticeAgain}
        >
          {practicingAgain ? "Starting…" : "Practice again"}
        </button>
        <Link href={backHref} className="btn-cta-secondary w-full sm:w-auto">
          Back to topics
        </Link>
      </div>

      {/* Review */}
      <section className="mx-auto mt-12 max-w-[720px] border-t border-mist pt-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-sans text-[16px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              Question review
            </h2>
            <p className="mt-1 text-[12px] text-muted-foreground">
              Check your answers and explanations
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowReview((v) => !v)}
            className="text-[12px] text-muted-foreground underline underline-offset-2 transition-colors hover:text-ink"
          >
            {showReview ? "Hide" : "Show review"}
          </button>
        </div>

        {showReview && (
          <div className="pop-in mt-5">
            <div className="flex flex-wrap items-center gap-1">
              {[
                { value: "all", label: "All", count: results.review.length },
                { value: "correct", label: "Correct", count: results.correctAnswers },
                { value: "incorrect", label: "Incorrect", count: results.wrongAnswers },
                { value: "unanswered", label: "Unanswered", count: unanswered },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterReview(opt.value)}
                  className={`rounded-full px-3 py-1 text-[12px] transition-colors ${
                    filterReview === opt.value
                      ? "bg-ink font-medium text-white"
                      : "text-muted-foreground hover:text-ink"
                  }`}
                >
                  {opt.label} ({opt.count})
                </button>
              ))}
            </div>

            <div className="mt-4 space-y-3">
              {filteredReview.length === 0 ? (
                <p className="py-8 text-center text-[12px] text-muted-foreground">
                  {filterReview === "unanswered"
                    ? "Unanswered questions aren't listed — every question was attempted."
                    : "Nothing in this filter."}
                </p>
              ) : (
                filteredReview.map((q) => (
                  <div
                    key={q.questionId}
                    className="rounded-2xl border border-mist bg-surface p-5"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                          q.isCorrect
                            ? "bg-[#5f8b66]/12 text-[#5f8b66]"
                            : "bg-[#b34048]/12 text-[#b34048]"
                        }`}
                      >
                        {q.isCorrect ? (
                          <CheckIcon className="h-3 w-3" />
                        ) : (
                          <XIcon className="h-3 w-3" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-[1.6] text-ink">{q.title}</p>

                        <div className="mt-3 space-y-1.5">
                          {q.options.map((option, oi) => {
                            const isThisCorrect = option.id === q.correctOptionId;
                            const isThisSelected = option.id === q.selectedOptionId;
                            return (
                              <div
                                key={option.id}
                                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[12px] ${
                                  isThisCorrect
                                    ? "bg-[#5f8b66]/8 text-[#3f6747]"
                                    : isThisSelected && !isThisCorrect
                                      ? "bg-[#b34048]/8 text-[#8f3038]"
                                      : "text-muted-foreground"
                                }`}
                              >
                                <span className="font-sans">
                                  {String.fromCharCode(65 + oi)}.
                                </span>
                                <span className="flex-1">{option.text}</span>
                                {isThisCorrect && <CheckIcon className="h-3 w-3" />}
                                {isThisSelected && !isThisCorrect && (
                                  <XIcon className="h-3 w-3" />
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {q.solution && (
                          <div className="mt-3 border-l-2 border-mist pl-3">
                            <p className="text-[12px] leading-[1.6] text-muted-foreground">
                              <span className="font-medium text-ink">Solution:</span>{" "}
                              {q.solution}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ResultStat({ value, label }) {
  return (
    <div>
      <p className="font-sans text-[18px] font-semibold leading-none tabular-nums tracking-[-0.02em] text-ink">
        {value}
      </p>
      <p className="mt-1.5 text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
