"use client";

import { useState, useEffect, useCallback, use } from "react";
import GoBack from "@/components/ui/GoBack";
import Button from "@/components/ui/Button";
import {
  getDiscussion,
  createComment,
  createReply,
  likeDiscussion,
  unlikeDiscussion,
  deleteDiscussion,
} from "@/lib/api/discussions";

export default function DiscussionDetailPage({ params }) {
  const { discussionId } = use(params);
  const [discussion, setDiscussion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [commentText, setCommentText] = useState("");
  const [saving, setSaving] = useState(false);
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setDiscussion(await getDiscussion(discussionId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [discussionId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleComment = async (e) => {
    e.preventDefault();
    if (saving || !commentText.trim()) return;
    setSaving(true);
    try {
      await createComment(discussionId, commentText.trim());
      setCommentText("");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (e) => {
    e.preventDefault();
    if (saving || !replyText.trim() || !replyTarget) return;
    setSaving(true);
    try {
      await createReply(replyTarget, replyText.trim());
      setReplyText("");
      setReplyTarget(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleLike = async () => {
    if (!discussion) return;
    try {
      if (discussion.likedByMe) {
        await unlikeDiscussion(discussionId);
      } else {
        await likeDiscussion(discussionId);
      }
      await load();
    } catch {
      await load();
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
        <GoBack className="mb-6" />
        <p className="text-13 text-slate">Loading discussion…</p>
      </div>
    );
  }

  if (error || !discussion) {
    return (
      <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
        <GoBack className="mb-6" />
        <div className="rounded-2xl bg-ash p-6 text-13 text-steel">
          <p>{error ? `Couldn't load: ${error}` : "Discussion not found."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[var(--page-max-width)] px-6 py-10">
      <GoBack className="mb-6" />
      <h1 className="font-polysans text-heading-lg tracking-[-0.02em] text-graphite">
        {discussion.title}
      </h1>
      <p className="mt-2 text-13 text-slate">
        {discussion.author} · {new Date(discussion.createdAt).toLocaleDateString()}
      </p>
      <div className="mt-6 whitespace-pre-wrap text-15 leading-[1.6] text-steel">
        {discussion.content}
      </div>
      <div className="mt-4 flex gap-3">
        <Button variant="secondary" onClick={toggleLike}>
          {discussion.likedByMe ? "Unlike" : "Like"} ({discussion.likes})
        </Button>
        <Button
          variant="ghost"
          onClick={async () => {
            if (!window.confirm("Delete this discussion and all its comments?")) return;
            try {
              await deleteDiscussion(discussionId);
              window.location.href = "/discussions";
            } catch (err) {
              setError(err.message);
            }
          }}
        >
          Delete
        </Button>
      </div>

      <section className="mt-10">
        <h2 className="font-polysans text-subheading text-graphite">Comments</h2>
        <form onSubmit={handleComment} className="mt-4 flex gap-3">
          <input
            type="text"
            aria-label="Write a comment"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment…"
            className="h-10 flex-1 rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
          />
          <Button type="submit" variant="primary">
            {saving ? "…" : "Post"}
          </Button>
        </form>
        <div className="mt-6 space-y-4">
          {(discussion.comments || []).map((c) => (
            <div key={c.id} className="rounded-2xl bg-ash p-4">
              <p className="text-13 text-slate">
                {c.author} · {new Date(c.createdAt).toLocaleDateString()}
              </p>
              <p className="mt-1 text-15 text-steel">{c.content}</p>
              <div className="mt-2">
                <button
                  type="button"
                  className="text-13 text-ember underline"
                  onClick={() => setReplyTarget(c.id)}
                >
                  Reply
                </button>
              </div>
              {(c.replies || []).map((r) => (
                <div key={r.id} className="ml-6 mt-3 rounded-xl bg-canvas p-3">
                  <p className="text-13 text-slate">
                    {r.author} · {new Date(r.createdAt).toLocaleDateString()}
                  </p>
                  <p className="mt-1 text-15 text-steel">{r.content}</p>
                </div>
              ))}
              {replyTarget === c.id && (
                <form onSubmit={handleReply} className="mt-3 flex gap-3">
                  <input
                    type="text"
                    aria-label="Write a reply"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a reply…"
                    className="h-9 flex-1 rounded-lg border border-mist bg-fog px-3 text-14 text-graphite"
                  />
                  <Button type="submit" variant="primary">
                    {saving ? "…" : "Reply"}
                  </Button>
                </form>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}