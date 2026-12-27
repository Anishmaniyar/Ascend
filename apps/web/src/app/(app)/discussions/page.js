"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ChatIcon,
  HeartIcon,
  ArrowRightIcon,
  UsersIcon,
} from "@/components/ui/icons";
import { getDiscussions, createDiscussion } from "@/lib/api/discussions";
import { formatDate } from "@/lib/profileView";

export default function DiscussionsPage() {
  const [discussions, setDiscussions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getDiscussions();
      setDiscussions(Array.isArray(data) ? data : data?.items || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setFormError("");
    try {
      const created = await createDiscussion({
        title: title.trim(),
        content: content.trim(),
        tag: tag.trim() || undefined,
      });
      setDiscussions((previous) => [created, ...(previous || [])]);
      setTitle("");
      setContent("");
      setTag("");
      setFormOpen(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Community</span>
          <h1 className="app-title">
            Discussions<span>Ask, share, and learn together.</span>
          </h1>
          <p className="app-sub">
            Ask questions, share shortcuts, and help fellow aspirants move
            forward.
          </p>
        </div>
        <div className="app-actions">
          <button
            type="button"
            className={`abtn${formOpen ? "" : " abtn--primary"}`}
            onClick={() => setFormOpen((value) => !value)}
            aria-expanded={formOpen}
          >
            {formOpen ? "Close form" : "New Discussion"}
            <ArrowRightIcon />
          </button>
        </div>
      </header>

      {formOpen && (
        <form onSubmit={handleCreate} className="app-panel">
          <div className="app-panel__head">
            <h2 className="app-panel__title">Start a discussion</h2>
            <span className="app-panel__meta">Visible to the community</span>
          </div>
          <div className="app-panel__body">
            <label className="app-field" htmlFor="discussion-title">
              <span className="app-field__label">Title</span>
              <input
                id="discussion-title"
                type="text"
                required
                minLength={5}
                maxLength={255}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What do you want to discuss?"
                className="app-input"
              />
            </label>
            <label className="app-field" htmlFor="discussion-content">
              <span className="app-field__label">Details</span>
              <textarea
                id="discussion-content"
                required
                minLength={10}
                maxLength={5000}
                rows={4}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="Share context, what you tried, where you're stuck…"
                className="app-textarea"
              />
            </label>
            <label className="app-field" htmlFor="discussion-tag">
              <span className="app-field__label">
                Tag <span className="font-normal text-faint">(optional)</span>
              </span>
              <input
                id="discussion-tag"
                type="text"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                placeholder="e.g. Probability"
                className="app-input"
              />
            </label>
            {formError && (
              <p className="text-[12px] text-negative" role="alert">
                {formError}
              </p>
            )}
          </div>
          <div className="app-panel__foot flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              className="abtn abtn--sm"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="abtn abtn--primary abtn--sm"
              disabled={saving}
            >
              {saving ? "Posting…" : "Post Discussion"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="app-empty">Loading discussions…</div>
      ) : error ? (
        <div className="app-empty">
          <strong>Couldn&apos;t load discussions</strong>
          <span>{error}</span>
          <button type="button" onClick={load} className="abtn abtn--sm mt-2">
            Try again
          </button>
        </div>
      ) : discussions.length === 0 ? (
        <div className="app-panel">
          <div className="app-empty">
            <strong>No discussions yet</strong>
            <span>Start the first one and get the conversation going.</span>
            <button
              type="button"
              className="abtn abtn--primary abtn--sm mt-2"
              onClick={() => setFormOpen(true)}
            >
              New Discussion
            </button>
          </div>
        </div>
      ) : (
        <>
          <section className="app-kpis" aria-label="Community summary">
            <div className="app-kpi">
              <span className="app-kpi__label">
                <ChatIcon /> Discussions
              </span>
              <span className="app-kpi__value">{discussions.length}</span>
              <span className="app-kpi__hint">Open conversations</span>
            </div>
            <div className="app-kpi">
              <span className="app-kpi__label">
                <UsersIcon /> Authors
              </span>
              <span className="app-kpi__value">
                {new Set(discussions.map((item) => item.author)).size}
              </span>
              <span className="app-kpi__hint">Contributors</span>
            </div>
            <div className="app-kpi">
              <span className="app-kpi__label">
                <HeartIcon /> Likes
              </span>
              <span className="app-kpi__value">
                {discussions.reduce((sum, item) => sum + (item.likes || 0), 0)}
              </span>
              <span className="app-kpi__hint">Across all threads</span>
            </div>
          </section>

          <section className="app-panel">
            <div className="app-panel__head">
              <h2 className="app-panel__title">Latest discussions</h2>
              <span className="app-panel__meta">
                {discussions.length} thread{discussions.length === 1 ? "" : "s"}
              </span>
            </div>
            <div className="app-panel__body app-panel__body--flush">
              <div className="app-list">
                {discussions.map((item) => (
                  <Link
                    key={item.id}
                    href={`/discussions/${item.id}`}
                    className="app-row"
                  >
                    <span className="app-row__icon">
                      <ChatIcon />
                    </span>
                    <span className="app-row__main">
                      <span className="app-row__title">{item.title}</span>
                      <span className="app-row__sub">
                        {item.snippet ||
                          item.content ||
                          "Open the thread to read the full discussion."}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-faint">
                        {item.tag && (
                          <span className="app-tag app-tag--outline">
                            {item.tag}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <ChatIcon className="h-3 w-3" />
                          {item.replies || 0} replies
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <HeartIcon className="h-3 w-3" />
                          {item.likes || 0} likes
                        </span>
                        <span>
                          {item.author} · {formatDate(item.createdAt)}
                        </span>
                      </span>
                    </span>
                    <ArrowRightIcon className="app-row__chevron" />
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
