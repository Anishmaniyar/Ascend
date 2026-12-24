// Shared Redis leaderboard key helpers so the service and outbox use the same keys.
export const formatWeekKey = () => {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
};

export const formatMonthKey = () => {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
};

export const LEADERBOARD_KEYS = Object.freeze({
  global: () => "leaderboard:global",
  weekly: () => `leaderboard:weekly:${formatWeekKey()}`,
  monthly: () => `leaderboard:monthly:${formatMonthKey()}`,
});
