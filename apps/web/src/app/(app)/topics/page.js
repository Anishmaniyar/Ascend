"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  SearchIcon,
  LayersIcon,
  ClipboardCheckIcon,
  ChartIcon,
} from "@/components/ui/icons";
import { getTopics } from "@/lib/api/topics";
import { getProgress } from "@/lib/api/profile";

const KNOWN_TRACKS = [
  "Quantitative Aptitude",
  "Logical Reasoning",
  "Verbal Ability",
];

function trackOf(topic) {
  const desc = topic.description || "";
  const prefix = desc.split(" - ")[0]?.trim();
  return KNOWN_TRACKS.includes(prefix) ? prefix : "General Aptitude";
}

export default function TopicsPage() {
  const router = useRouter();
  const [topics, setTopics] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("az");
  const [category, setCategory] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [list, progressData] = await Promise.all([
        getTopics(),
        getProgress().catch(() => null),
      ]);
      setTopics(list);
      setProgress(progressData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const progressByTopic = useMemo(() => {
    const map = {};
    for (const item of progress?.topics || []) map[item.id] = item;
    return map;
  }, [progress]);

  const enriched = useMemo(() => {
    return (topics || []).map((topic) => {
      const totalQuestions = (topic.subtopics || []).reduce(
        (sum, sub) => sum + (sub._count?.questions ?? 0),
        0,
      );
      const p = progressByTopic[topic.id];
      const attempted = p?.attempted ?? p?.solved ?? 0;
      const total = p?.total || totalQuestions;
      const percent =
        total > 0 ? Math.round((Math.min(attempted, total) / total) * 100) : 0;
      return {
        ...topic,
        totalQuestions,
        progressTotal: total,
        attempted,
        percent,
        accuracy: Math.round(Number(p?.accuracy || 0)),
        track: trackOf(topic),
      };
    });
  }, [topics, progressByTopic]);

  const tracks = useMemo(() => {
    const found = [...new Set(enriched.map((topic) => topic.track))];
    const order = [...KNOWN_TRACKS, "General Aptitude"];
    return found.sort((a, b) => {
      const ai = order.indexOf(a);
      const bi = order.indexOf(b);
      return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    });
  }, [enriched]);

  const rows = useMemo(() => {
    let list = enriched;
    if (category !== "all") list = list.filter((t) => t.track === category);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description || "").toLowerCase().includes(q) ||
          (t.subtopics || []).some((sub) => sub.title.toLowerCase().includes(q)),
      );
    }
    const sorted = [...list];
    switch (sort) {
      case "za":
        sorted.sort((a, b) => b.title.localeCompare(a.title));
        break;
      case "most":
        sorted.sort((a, b) => b.totalQuestions - a.totalQuestions);
        break;
      case "least":
        sorted.sort((a, b) => a.totalQuestions - b.totalQuestions);
        break;
      case "progress":
        sorted.sort((a, b) => b.percent - a.percent);
        break;
      default:
        sorted.sort((a, b) => a.title.localeCompare(b.title));
    }
    return sorted;
  }, [enriched, category, search, sort]);

  const summary = useMemo(() => {
    const subtopicCount = enriched.reduce(
      (sum, topic) => sum + (topic.subtopics?.length || 0),
      0,
    );
    const topicQuestions = enriched.reduce(
      (sum, topic) => sum + (topic.progressTotal || 0),
      0,
    );
    const attempted = enriched.reduce((sum, topic) => sum + topic.attempted, 0);
    const questionCount = Math.max(
      topicQuestions,
      progress?.radial?.questionsSolved?.total || 0,
    );
    const overall =
      questionCount > 0 ? Math.round((attempted / questionCount) * 100) : 0;
    return { subtopicCount, questionCount, attempted, overall };
  }, [enriched, progress]);

  if (loading) {
    return (
      <div className="app-page">
        <div className="app-empty">Loading topics…</div>
      </div>
    );
  }

  if (error || !topics) {
    return (
      <div className="app-page">
        <div className="app-empty">
          <strong>Couldn&apos;t load topics</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Curriculum</span>
          <h1 className="app-title">
            Topics<span>A structured path to better preparation.</span>
          </h1>
          <p className="app-sub">
            Explore quantitative aptitude, logical reasoning and verbal ability
            topic by topic, then jump into the subtopic you want to work on
            next.
          </p>
        </div>
        <div className="app-actions">
          <button
            type="button"
            className="abtn abtn--primary"
            onClick={() => {
              const first =
                rows.find((topic) => topic.progressTotal > 0) || rows[0];
              if (first) window.location.href = `/topics/${first.id}`;
            }}
          >
            Start learning <ArrowRightIcon />
          </button>
        </div>
      </header>

      <section className="app-kpis" aria-label="Topic summary">
        <div className="app-kpi">
          <span className="app-kpi__label">
            <LayersIcon /> Tracks
          </span>
          <span className="app-kpi__value">{tracks.length}</span>
          <span className="app-kpi__hint">{topics.length} topics</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ClipboardCheckIcon /> Subtopics
          </span>
          <span className="app-kpi__value">{summary.subtopicCount}</span>
          <span className="app-kpi__hint">Focused practice units</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ChartIcon /> Questions
          </span>
          <span className="app-kpi__value">{summary.questionCount}</span>
          <span className="app-kpi__hint">{summary.attempted} solved</span>
        </div>
        <div className="app-kpi">
          <span className="app-kpi__label">
            <ArrowRightIcon /> Overall
          </span>
          <span className="app-kpi__value">{summary.overall}%</span>
          <span className="app-kpi__hint">Progress across topics</span>
        </div>
      </section>

      <div className="app-toolbar">
        <div className="app-tabs" role="tablist" aria-label="Topic track">
          <button
            type="button"
            role="tab"
            aria-selected={category === "all"}
            onClick={() => setCategory("all")}
            className={`app-tab${category === "all" ? " is-active" : ""}`}
          >
            All
          </button>
          {tracks.map((track) => (
            <button
              key={track}
              type="button"
              role="tab"
              aria-selected={category === track}
              onClick={() => setCategory(track)}
              className={`app-tab${category === track ? " is-active" : ""}`}
            >
              {track}
            </button>
          ))}
        </div>

        <div className="app-toolbar__group">
          <div className="app-search">
            <SearchIcon />
            <input
              type="text"
              placeholder="Search topics or subtopics"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="app-input"
              aria-label="Search topics"
            />
          </div>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value)}
            className="app-select"
            aria-label="Sort topics"
          >
            <option value="az">Sort: A – Z</option>
            <option value="za">Sort: Z – A</option>
            <option value="most">Most questions</option>
            <option value="least">Least questions</option>
            <option value="progress">Most progress</option>
          </select>
          <select
            value=""
            onChange={(event) => {
              if (event.target.value) router.push(`/topics/${event.target.value}`);
            }}
            className="app-select"
            aria-label="Jump to a topic"
          >
            <option value="">Jump to a topic…</option>
            {rows.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="app-panel">
        <div className="app-panel__head">
          <h2 className="app-panel__title">Topics</h2>
          <span className="app-panel__meta">
            {rows.length} of {topics.length} topics
          </span>
        </div>
        <div className="app-panel__body app-panel__body--flush">
          {rows.length > 0 ? (
            <div className="app-list">
              {rows.map((topic, index) => (
                <Link
                  key={topic.id}
                  href={`/topics/${topic.id}`}
                  className="app-row"
                >
                  <span className="app-num">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="app-row__icon">
                    <LayersIcon />
                  </span>
                  <span className="app-row__main">
                    <span className="app-row__title">{topic.title}</span>
                    <span className="app-row__sub">
                      {topic.track} · {topic.subtopics?.length || 0} subtopic
                      {(topic.subtopics?.length || 0) === 1 ? "" : "s"} ·{" "}
                      {topic.progressTotal || topic.totalQuestions} question
                      {(topic.progressTotal || topic.totalQuestions) === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="app-tag app-tag--outline">
                    {topic.track}
                  </span>
                  <span className="app-bar" aria-label={`${topic.percent}% complete`}>
                    <span className="app-bar__meta">
                      <span>
                        {topic.attempted}/{topic.progressTotal || topic.totalQuestions || 0}
                      </span>
                      <strong>{topic.percent}%</strong>
                    </span>
                    <span className="app-bar__track">
                      <i style={{ width: `${topic.percent}%` }} />
                    </span>
                  </span>
                  <ArrowRightIcon className="app-row__chevron" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="app-empty">
              <strong>No topics match your filters</strong>
              <span>Try another track or clear the search.</span>
              <button
                type="button"
                className="abtn abtn--sm mt-2"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
