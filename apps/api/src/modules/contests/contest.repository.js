import prisma from "../../db.js";

const select = {
  id: true,
  title: true,
  description: true,
  type: true,
  company: true,
  difficulty: true,
  startsAt: true,
  endsAt: true,
  durationMin: true,
  totalQuestions: true,
  _count: { select: { registrations: true, questions: true } },
  questions: {
    select: {
      question: {
        select: {
          id: true,
          title: true,
          difficulty: true,
          type: true,
          options: { select: { id: true, text: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  },
};

export const findContests = async () => {
  return await prisma.contest.findMany({
    select,
    orderBy: { startsAt: "asc" },
  });
};

export const findContestById = async (contestId) => {
  return await prisma.contest.findUnique({
    where: { id: contestId },
    select,
  });
};

export const findUserRegistrations = async (userId) => {
  const rows = await prisma.contestRegistration.findMany({
    where: { userId },
    select: { contestId: true },
  });
  return new Set(rows.map((r) => r.contestId));
};

export const findRegistration = async (contestId, userId) => {
  return await prisma.contestRegistration.findUnique({
    where: { contestId_userId: { contestId, userId } },
  });
};

export const createRegistration = async (contestId, userId) => {
  return await prisma.contestRegistration.create({
    data: { contestId, userId },
  });
};

export const deleteRegistration = async (contestId, userId) => {
  return await prisma.contestRegistration.delete({
    where: { contestId_userId: { contestId, userId } },
  });
};

export const createContest = async (data) => {
  const { questionIds, ...rest } = data;
  if (questionIds && questionIds.length > 0) {
    return await prisma.$transaction(async (tx) => {
      const contest = await tx.contest.create({ data: { ...rest, totalQuestions: questionIds.length } });
      await tx.contestQuestion.createMany({
        data: questionIds.map((qid) => ({ contestId: contest.id, questionId: qid })),
      });
      return await tx.contest.findUnique({ where: { id: contest.id }, select });
    });
  }
  return await prisma.contest.create({ data: rest, select });
};

export const updateContest = async (contestId, data) => {
  const { questionIds, ...rest } = data;
  if (questionIds) {
    return await prisma.$transaction(async (tx) => {
      await tx.contest.update({ where: { id: contestId }, data: { ...rest, totalQuestions: questionIds.length } });
      await tx.contestQuestion.deleteMany({ where: { contestId } });
      if (questionIds.length > 0) {
        await tx.contestQuestion.createMany({
          data: questionIds.map((qid) => ({ contestId, questionId: qid })),
        });
      }
      return await tx.contest.findUnique({ where: { id: contestId }, select });
    });
  }
  return await prisma.contest.update({ where: { id: contestId }, data: rest, select });
};

export const deleteContest = async (contestId) => {
  return await prisma.contest.delete({ where: { id: contestId } });
};
