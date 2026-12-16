import { apiFetch } from "@/lib/auth/session";

async function unwrap(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${what}: ${body.message || `Request failed (${res.status})`}`);
  return body.data;
}

export const getLeaderboard = async ({ period = "alltime", sort = "score" } = {}) =>
  unwrap(await apiFetch(`/leaderboard?period=${period}&sort=${sort}`), "Load leaderboard");

export const getUserRank = async () =>
  unwrap(await apiFetch("/leaderboard/rank"), "Load user rank");

export const getTopUsers = async () =>
  unwrap(await apiFetch("/leaderboard/top"), "Load top users");

export const awardXP = async (data) =>
  unwrap(await apiFetch("/leaderboard/xp/award", { method: "POST", body: JSON.stringify(data) }), "Award XP");

export const rebuildLeaderboards = async () =>
  unwrap(await apiFetch("/leaderboard/rebuild", { method: "POST" }), "Rebuild leaderboards");