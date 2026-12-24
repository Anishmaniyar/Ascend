import prisma from "../../db.js";
import { logger } from "../../shared/logger/logger.js";
import {
  getRedisClient,
  invalidateCachePattern,
  CACHE_PATTERNS,
} from "../../cache/redis.client.js";
import { LEADERBOARD_KEYS } from "../leaderboard/leaderboard.keys.js";

export const OUTBOX_EVENT_TYPES = Object.freeze({
  XP_AWARDED: "XP_AWARDED",
});

export const MAX_OUTBOX_ATTEMPTS = 5;
export const OUTBOX_LEASE_MS = 5 * 60 * 1000;

// Persist an outbox event inside the caller's transaction so the business
// change and the event commit together (or both roll back).
export const enqueueOutboxEvent = async (tx, eventType, payload) => {
  return await tx.outboxEvent.create({
    data: { eventType, payload },
    select: { id: true },
  });
};

// Idempotent projection: read the authoritative XP from PostgreSQL and write
// absolute scores into Redis (so re-processing never double-counts).
export const applyXpAwardedProjection = async (payload = {}) => {
  const userId = payload.userId;
  if (!userId) return;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, xp: true },
  });
  if (!user) return;

  const redis = await getRedisClient();
  if (typeof redis.zAdd !== "function") return; // memory fallback: skip

  await redis.zAdd(LEADERBOARD_KEYS.global(), { score: user.xp, value: userId });
  const weekly = LEADERBOARD_KEYS.weekly();
  await redis.zAdd(weekly, { score: user.xp, value: userId });
  await redis.expire(weekly, 7 * 24 * 60 * 60);
  const monthly = LEADERBOARD_KEYS.monthly();
  await redis.zAdd(monthly, { score: user.xp, value: userId });
  await redis.expire(monthly, 30 * 24 * 60 * 60);

  await invalidateCachePattern(CACHE_PATTERNS.LEADERBOARD);
};

export const processOutboxEvent = async (event) => {
  switch (event.eventType) {
    case OUTBOX_EVENT_TYPES.XP_AWARDED:
      await applyXpAwardedProjection(event.payload || {});
      return { ok: true };
    default:
      throw new Error(`Unknown outbox event type: ${event.eventType}`);
  }
};

// Atomically claim a batch of due PENDING events. A conditional update ensures
// two workers cannot claim the same row.
export const claimOutboxBatch = async (limit = 20) => {
  const now = new Date();

  // Recover events stuck in PROCESSING after a worker crash: the lease
  // (availableAt set to claim time + OUTBOX_LEASE_MS) has expired.
  await prisma.outboxEvent.updateMany({
    where: { status: "PROCESSING", availableAt: { lte: now } },
    data: { status: "PENDING" },
  });

  const candidates = await prisma.outboxEvent.findMany({
    where: { status: "PENDING", availableAt: { lte: now } },
    orderBy: { availableAt: "asc" },
    take: limit,
  });

  const leaseUntil = new Date(now.getTime() + OUTBOX_LEASE_MS);
  const claimed = [];
  for (const event of candidates) {
    const res = await prisma.outboxEvent.updateMany({
      where: { id: event.id, status: "PENDING" },
      data: {
        status: "PROCESSING",
        attempts: { increment: 1 },
        availableAt: leaseUntil,
      },
    });
    if (res.count === 1) claimed.push({ ...event, attempts: event.attempts + 1 });
  }
  return claimed;
};

export const markOutboxProcessed = async (id) => {
  await prisma.outboxEvent.update({
    where: { id },
    data: { status: "DONE", processedAt: new Date(), lastError: null },
  });
};

export const markOutboxFailed = async (id, attempts, error) => {
  const permanent = attempts >= MAX_OUTBOX_ATTEMPTS;
  const delayMs = Math.min(1000 * 2 ** (attempts - 1), 60_000);
  await prisma.outboxEvent.update({
    where: { id },
    data: {
      status: permanent ? "FAILED" : "PENDING",
      lastError: String(error?.message || error).slice(0, 1000),
      availableAt: permanent ? undefined : new Date(Date.now() + delayMs),
    },
  });
};

// Process one batch; returns counts. Safe to call repeatedly/from workers.
export const processOutboxBatch = async (limit = 20) => {
  const claimed = await claimOutboxBatch(limit);
  let processed = 0;
  let failed = 0;
  for (const event of claimed) {
    try {
      await processOutboxEvent(event);
      await markOutboxProcessed(event.id);
      processed++;
    } catch (error) {
      await markOutboxFailed(event.id, event.attempts, error);
      failed++;
      logger.warn(
        { outboxEventId: event.id, eventType: event.eventType, errorMessage: error.message },
        "Outbox event processing failed",
      );
    }
  }
  return { claimed: claimed.length, processed, failed };
};

export const getOutboxStats = async () => {
  const groups = await prisma.outboxEvent.groupBy({
    by: ["status"],
    _count: { _all: true },
  });
  const stats = { PENDING: 0, PROCESSING: 0, DONE: 0, FAILED: 0 };
  for (const g of groups) stats[g.status] = g._count._all;
  return stats;
};
