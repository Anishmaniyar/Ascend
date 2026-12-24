// Discussions API client.
import { apiFetch } from "@/lib/auth/session";

async function unwrap(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      body.errors?.map((e) => `${e.field}: ${e.message}`).join("; ") ||
      body.message ||
      `Request failed (${res.status})`;
    throw new Error(`${what}: ${detail}`);
  }
  return body.data;
}

export const getDiscussions = async () =>
  unwrap(await apiFetch("/discussions"), "Load discussions");

export const getDiscussion = async (id) =>
  unwrap(await apiFetch(`/discussions/${id}`), "Load discussion");

export const createDiscussion = async ({ title, content, tag }) =>
  unwrap(
    await apiFetch("/discussions", {
      method: "POST",
      body: JSON.stringify({ title, content, tag }),
    }),
    "Create discussion",
  );

export const updateDiscussion = async (id, { title, content, tag }) =>
  unwrap(
    await apiFetch(`/discussions/${id}`, {
      method: "PUT",
      body: JSON.stringify({ title, content, tag }),
    }),
    "Update discussion",
  );

export const deleteDiscussion = async (id) =>
  unwrap(await apiFetch(`/discussions/${id}`, { method: "DELETE" }), "Delete discussion");

export const createComment = async (id, content) =>
  unwrap(
    await apiFetch(`/discussions/${id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
    "Create comment",
  );

export const createReply = async (commentId, content) =>
  unwrap(
    await apiFetch(`/discussions/comments/${commentId}/replies`, {
      method: "POST",
      body: JSON.stringify({ content }),
    }),
    "Create reply",
  );

export const likeDiscussion = async (id) =>
  unwrap(await apiFetch(`/discussions/${id}/like`, { method: "POST" }), "Like discussion");

export const unlikeDiscussion = async (id) =>
  unwrap(await apiFetch(`/discussions/${id}/like`, { method: "DELETE" }), "Unlike discussion");