"use client";

import { useState, useEffect, useCallback, use } from "react";
import {
  ClockIcon,
  CalendarIcon,
  UsersIcon,
  ClipboardCheckIcon,
  TrophyIcon,
} from "@/components/ui/icons";
import GoBack from "@/components/ui/GoBack";
import Button from "@/components/ui/Button";
import {
  getContest,
  registerForContest,
  unregisterFromContest,
  submitContestAttempt,
  getContestAttempts,
  getContestResults,
} from "@/lib/api/contests";

// ─── Helpers ───────────────────────────────────────────────────────────
function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

const TYPE_LABEL = { WEEKLY: "Weekly", COMPANY: "Company" };
const DIFF_LABEL = { EASY: "Easy", MEDIUM: "Medium", HARD: "Hard" };

export default function ContestDetailPage({ params }) {
  const { contestId } = use(params);
  const [contest, setContest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState({});
  const [selected, setSelected] = useState({});
  const [submittingId, setSubmittingId] = useState(null);
  const [results, setResults] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const c = await getContest(contestId);
      setContest(c);
      if (c.status === "ended") {
        try {
          const res = await getContestResults(contestId);
          setResults(res);
        } catch {
          setResults(null);
        }
      } else if (c.registered) {
        try {
          const list = await getContestAttempts(contestId);
          const map = {};
          for (const a of list || []) map[a.questionId] = a;
          setAttempts(map);
        } catch {
          setAttempts({});
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [contestId]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRegistration = async () => {
    if (busy || !contest) return;
    setBusy(true);
    try {
      if (contest.registered) {
        await unregisterFromContest(contest.id);
      } else {
        await registerForContest(contest.id);
      }
      await load();
    } catch {
      await load();
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async (questionId) => {
    const selectedOptionId = selected[questionId];
    if (!selectedOptionId || submittingId) return;
    setSubmittingId(questionId);
    try {
      const res = await submitContestAttempt(contest.id, {
        questionId,
        selectedOptionId,
      });
      setAttempts((prev) => ({
        ...prev,
        [questionId]: {
          questionId,
          selectedOptionId,
          isCorrect: res.isCorrect,
        },
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmittingId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
        <GoBack className="mb-6" />
        <p className="text-13 text-slate">Loading contest…</p>
      </div>
    );
  }

  if (error || !contest) {
    return (
      <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
        <GoBack className="mb-6" />
        <div className="rounded-2xl bg-ash p-6 text-13 text-steel">
          <p>
            {error ? `Couldn't load this contest: ${error}` : "Contest not found."}
          </p>
          {error && (
            <button
              type="button"
              onClick={load}
              className="mt-3 font-polysans text-graphite underline underline-offset-2 hover:text-ember"
            >
              Try again
            </button>
          )}
        </div>
      </div>
    );
  }

  const questions = contest.questions || [];
  const answeredCount = Object.keys(attempts).length;
  const correctCount = Object.values(attempts).filter((a) => a.isCorrect).length;

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <GoBack className="mb-6" />

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-ember/10 px-2.5 py-0.5 text-[11px] font-medium text-ember">
              {TYPE_LABEL[contest.type] || contest.type}
            </span>
            {contest.status === "live" && (
              <span className="inline-flex items-center rounded-full bg-success/10 px-2.5 py-0.5 text-[11px] font-medium text-success">
                Live now
              </span>
            )}
            {contest.status === "ended" && (
              <span className="inline-flex items-center rounded-full bg-fog px-2.5 py-0.5 text-[11px] font-medium text-slate">
                Ended
              </span>
            )}
            {contest.status === "upcoming" && (
              <span className="inline-flex items-center rounded-full bg-fog px-2.5 py-0.5 text-[11px] font-medium text-slate">
                Upcoming
              </span>
            )}
          </div>
          <h1 className="mt-3 font-polysans text-heading-lg tracking-[-0.02em] text-graphite">
            {contest.title}
          </h1>
          {contest.description && (
            <p className="mt-2 max-w-[56ch] text-15 leading-[1.5] text-steel">
              {contest.description}
            </p>
          )}
          {contest.company && (
            <p className="mt-1 text-13 text-slate">{contest.company}</p>
          )}
        </div>

        <div className="shrink-0">
          {contest.status === "ended" ? (
            <p className="text-13 text-slate">
              {contest.registered
                ? "You participated in this contest."
                : "Registration is closed."}
            </p>
          ) : contest.registered ? (
            <Button variant="secondary" onClick={toggleRegistration}>
              {busy ? "…" : "Registered — Cancel"}
            </Button>
          ) : (
            <Button variant="primary" onClick={toggleRegistration}>
              {busy ? "…" : "Register Now"}
            </Button>
          )}
        </div>
      </div>

      {error && <p className="mt-4 text-13 text-ember">{error}</p>}

      {/* Info grid */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[
          { label: "Starts", value: `${formatDate(contest.startsAt)} · ${formatTime(contest.startsAt)}`, icon: CalendarIcon },
          { label: "Ends", value: `${formatDate(contest.endsAt)} · ${formatTime(contest.endsAt)}`, icon: CalendarIcon },
          { label: "Duration", value: `${contest.durationMin} minutes`, icon: ClockIcon },
          { label: "Questions", value: contest.totalQuestions, icon: ClipboardCheckIcon },
          { label: "Participants", value: contest.participants, icon: UsersIcon },
          { label: "Difficulty", value: DIFF_LABEL[contest.difficulty] || contest.difficulty, icon: TrophyIcon },
        ].map((row) => {
          const Icon = row.icon;
          return (
            <div key={row.label} className="rounded-2xl bg-ash p-5">
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-slate" />
                <span className="font-polysans text-13 tracking-[-0.02em] text-slate">
                  {row.label}
                </span>
              </div>
              <p className="mt-2 font-polysans text-subheading tracking-[-0.02em] text-graphite">
                {row.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Live taking */}
      {contest.status === "live" && contest.registered && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-polysans text-subheading tracking-[-0.02em] text-graphite">
              Questions
            </h2>
            <p className="text-13 text-slate">
              Answered {answeredCount} / {questions.length} · Correct {correctCount}
            </p>
          </div>

          {questions.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-ash p-6 text-13 text-steel">
              This contest has no questions yet.
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {questions.map((q, index) => {
                const attempt = attempts[q.id];
                return (
                  <div key={q.id} className="rounded-2xl border border-mist bg-canvas p-5">
                    <p className="font-polysans text-15 tracking-[-0.02em] text-graphite">
                      {index + 1}. {q.title}
                    </p>
                    <div className="mt-4 grid gap-2">
                      {(q.options || []).map((opt) => {
                        const isSelected = attempt
                          ? attempt.selectedOptionId === opt.id
                          : selected[q.id] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={Boolean(attempt)}
                            onClick={() =>
                              setSelected((prev) => ({ ...prev, [q.id]: opt.id }))
                            }
                            className={`rounded-lg border px-4 py-2.5 text-left text-14 transition-colors ${
                              isSelected
                                ? "border-graphite bg-fog text-graphite"
                                : "border-mist bg-canvas text-steel hover:border-graphite"
                            } ${attempt ? "cursor-default opacity-90" : ""}`}
                          >
                            {opt.text}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex items-center justify-between">
                      <div>
                        {attempt && (
                          <span
                            className={`text-13 font-medium ${
                              attempt.isCorrect ? "text-success" : "text-ember"
                            }`}
                          >
                            {attempt.isCorrect ? "Correct" : "Incorrect"}
                          </span>
                        )}
                      </div>
                      {!attempt && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => submitAnswer(q.id)}
                        >
                          {submittingId === q.id ? "…" : "Submit Answer"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {contest.status === "live" && !contest.registered && (
        <div className="mt-8 rounded-2xl bg-ash p-6 text-13 text-steel">
          Register to take part in this live contest.
        </div>
      )}

      {/* Ended results */}
      {contest.status === "ended" && (
        <section className="mt-10">
          <h2 className="font-polysans text-subheading tracking-[-0.02em] text-graphite">
            Final Rankings
          </h2>
          {!results || results.pending || !results.results?.length ? (
            <div className="mt-4 rounded-2xl bg-ash p-6 text-13 text-steel">
              Results for this contest have not been published yet.
            </div>
          ) : (
            <div className="mt-4 overflow-hidden rounded-2xl border border-mist bg-canvas">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-mist bg-fog/50">
                    {["Rank", "Participant", "Score", "Accuracy"].map((h) => (
                      <th
                        key={h}
                        className="px-4 py-3 text-left text-[12px] font-normal uppercase tracking-wider text-slate"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-mist">
                  {results.results.map((r, i) => (
                    <tr key={r.userId || i}>
                      <td className="px-4 py-3 text-13 text-graphite">{r.rank}</td>
                      <td className="px-4 py-3 text-13 text-graphite">
                        {r.user?.name || r.name || "Learner"}
                      </td>
                      <td className="px-4 py-3 text-13 text-graphite">{r.score}</td>
                      <td className="px-4 py-3 text-13 text-steel">
                        {Number(r.accuracy).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {contest.status === "upcoming" && (
        <div className="mt-8 rounded-2xl border border-dashed border-mist px-6 py-5">
          <p className="text-13 leading-[1.6] text-slate">
            {contest.registered
              ? "You're registered. Questions open when the contest goes live."
              : "Register now. Questions open when the contest goes live."}
          </p>
        </div>
      )}
    </div>
  );
}
