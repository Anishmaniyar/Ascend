import { apiFetch } from "@/lib/auth/session";

async function unwrap(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${what}: ${body.message || `Request failed (${res.status})`}`);
  return body.data;
}

export const getCompanies = async () =>
  unwrap(await apiFetch("/company/"), "Load companies");

export const getCompany = async (companyId) =>
  unwrap(await apiFetch(`/company/${companyId}`), "Load company");

export const getCollections = async (companyId) =>
  unwrap(await apiFetch(`/company/${companyId}/collections`), "Load collections");

export const getCollection = async (companyId, collectionId) =>
  unwrap(await apiFetch(`/company/${companyId}/collections/${collectionId}`), "Load collection");

export const submitCompanyAttempt = async (companyId, collectionId, data) =>
  unwrap(
    await apiFetch(`/company/${companyId}/collections/${collectionId}/attempts`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
    "Submit attempt",
  );

export const getCompanyAttempts = async (companyId, collectionId) =>
  unwrap(await apiFetch(`/company/${companyId}/collections/${collectionId}/attempts/user`), "Load attempts");

export const getCompanyProgress = async (companyId, collectionId) =>
  unwrap(await apiFetch(`/company/${companyId}/collections/${collectionId}/progress`), "Load progress");

export const getStrongWeakTopics = async (userId) =>
  unwrap(await apiFetch(`/company/users/${userId}/strong-weak-topics`), "Load strong/weak topics");

export const refreshCompanyAnalytics = async () =>
  unwrap(await apiFetch("/company/admin/refresh-analytics", { method: "POST" }), "Refresh analytics");