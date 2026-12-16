import { apiFetch } from "@/lib/auth/session";

async function unwrap(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${what}: ${body.message || `Request failed (${res.status})`}`);
  return body.data;
}

export const createTopic = async (data) =>
  unwrap(await apiFetch("/admin/topics", { method: "POST", body: JSON.stringify(data) }), "Create topic");

export const updateTopic = async (id, data) =>
  unwrap(await apiFetch(`/admin/topics/${id}`, { method: "PATCH", body: JSON.stringify(data) }), "Update topic");

export const deleteTopic = async (id) =>
  unwrap(await apiFetch(`/admin/topics/${id}`, { method: "DELETE" }), "Delete topic");

export const createSubtopic = async (data) =>
  unwrap(await apiFetch("/admin/subtopics", { method: "POST", body: JSON.stringify(data) }), "Create subtopic");

export const updateSubtopic = async (id, data) =>
  unwrap(await apiFetch(`/admin/subtopics/${id}`, { method: "PATCH", body: JSON.stringify(data) }), "Update subtopic");

export const deleteSubtopic = async (id) =>
  unwrap(await apiFetch(`/admin/subtopics/${id}`, { method: "DELETE" }), "Delete subtopic");

export const createQuestion = async (data) =>
  unwrap(await apiFetch("/admin/questions", { method: "POST", body: JSON.stringify(data) }), "Create question");

export const updateQuestion = async (id, data) =>
  unwrap(await apiFetch(`/admin/questions/${id}`, { method: "PATCH", body: JSON.stringify(data) }), "Update question");

export const deleteQuestion = async (id) =>
  unwrap(await apiFetch(`/admin/questions/${id}`, { method: "DELETE" }), "Delete question");

export const createSheet = async (data) =>
  unwrap(await apiFetch("/admin/sheets/", { method: "POST", body: JSON.stringify(data) }), "Create sheet");

export const updateSheet = async (id, data) =>
  unwrap(await apiFetch(`/admin/sheets/${id}`, { method: "PATCH", body: JSON.stringify(data) }), "Update sheet");

export const deleteSheet = async (id) =>
  unwrap(await apiFetch(`/admin/sheets/${id}`, { method: "DELETE" }), "Delete sheet");

export const createContest = async (data) =>
  unwrap(await apiFetch("/admin/contests", { method: "POST", body: JSON.stringify(data) }), "Create contest");

export const updateContest = async (id, data) =>
  unwrap(await apiFetch(`/admin/contests/${id}`, { method: "PATCH", body: JSON.stringify(data) }), "Update contest");

export const deleteContest = async (id) =>
  unwrap(await apiFetch(`/admin/contests/${id}`, { method: "DELETE" }), "Delete contest");