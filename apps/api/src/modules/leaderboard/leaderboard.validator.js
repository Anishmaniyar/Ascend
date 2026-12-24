import { z } from "zod";

export const leaderboardQuerySchema = z.object({
  query: z.object({
    period: z
      .enum(["weekly", "monthly", "alltime"], {
        error: "Period must be weekly, monthly or alltime",
      })
      .optional()
      .default("alltime"),
    sort: z
      .enum(["score", "questions", "accuracy", "streak"], {
        error: "Sort must be score, questions, accuracy or streak",
      })
      .optional()
      .default("score"),
  }),
});

export const awardXPSchema = z.object({
  body: z.object({
    delta: z.number().int().positive("Delta must be a positive integer"),
    reason: z.enum(
      ["correct_answer", "session_complete", "test_complete", "streak_bonus"],
      { error: "Unknown XP reason" },
    ),
    source: z.enum(
      ["practice_attempt", "practice_session", "test_completion", "streak_bonus"],
      { error: "Unknown XP source" },
    ),
    sessionId: z.string().uuid("Session ID must be a valid UUID").optional(),
    questionId: z.string().uuid("Question ID must be a valid UUID").optional(),
  }),
});
