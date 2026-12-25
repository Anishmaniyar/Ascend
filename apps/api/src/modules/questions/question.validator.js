import { z } from "zod";

export const questionsQuerySchema = z.object({
  query: z.object({
    subtopicId: z.uuid({ error: "Must be a valid UUID format" }).optional(),
    topicId: z.uuid({ error: "Must be a valid UUID format" }).optional(),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
    companyName: z.string().optional(),
    search: z.string().optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().positive().optional(),
    sortBy: z.enum(["createdAt", "title", "difficulty"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  }),
});

export const questionIdParamSchema = z.object({
  params: z.object({
    questionId: z.uuid({ error: "Must be a valid UUID format" }),
  }),
});