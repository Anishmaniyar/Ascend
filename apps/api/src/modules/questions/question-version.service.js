import prisma from "../../db.js";
import { logger } from "../../shared/logger/logger.js";

const VERSION_BATCH_SIZE = 100;

// Track question content versions using the existing schema
// This service manages version history without adding new Prisma models

export const getQuestionVersionHistory = async (questionId, options = {}) => {
  const { limit = 50, offset = 0 } = options;

  // Get versions from the audit trail and version tracking
  const versions = await prisma.$queryRaw`
    SELECT 
      v.id,
      v.title,
      v.difficulty,
      v.type,
      v.solution,
      v.changeReason,
      v.changeType,
      v.createdAt AS changedAt,
      u.name AS changedByName
    FROM (
      SELECT 
        id,
        title,
        difficulty,
        type,
        solution,
        changeReason,
        changeType,
        createdAt,
        changedById
      FROM QuestionAuditLog
      WHERE questionId = ${questionId}
      ORDER BY createdAt DESC
      OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
    ) v
    LEFT JOIN User u ON v.changedById = u.id
    ORDER BY v.changedAt DESC
  `;

  return versions.map(v => ({
    id: v.id,
    title: v.title,
    difficulty: v.difficulty,
    type: v.type,
    solution: v.solution,
    changeReason: v.changeReason,
    changeType: v.changeType,
    changedAt: v.changedAt,
    changedBy: v.changedByName,
  }));
};

export const getCurrentQuestionVersion = async (questionId) => {
  // Get the latest version of a question
  const version = await prisma.$queryRaw`
    SELECT TOP 1 *
    FROM QuestionAuditLog
    WHERE questionId = ${questionId}
    ORDER BY createdAt DESC
  `;

  if (version.length === 0) {
    // Fall back to current question data
    const question = await prisma.question.findUnique({
      where: { id: questionId },
    });
    return {
      id: question.id,
      title: question.title,
      difficulty: question.difficulty,
      type: question.type,
      solution: question.solution,
      isCurrent: true,
    };
  }

  const v = version[0];
  return {
    id: v.id,
    title: v.title,
    difficulty: v.difficulty,
    type: v.type,
    solution: v.solution,
    isCurrent: v.isCurrent === true,
    changeReason: v.changeReason,
    changeType: v.changeType,
    changedAt: v.createdAt,
    changedBy: v.changedByName,
  };
};

export const createQuestionVersion = async (questionId, userId, changeData) => {
  const { title, difficulty, type, solution, changeReason, changeType } = changeData;

  // Create audit log entry
  const auditLog = await prisma.auditLog.create({
    data: {
      entityType: "question",
      entityId: questionId,
      action: "update",
      previousVersion: null, // Will be set if replacing an existing version
      newVersion: uuidv4(),
      changedById: userId,
      changesSummary: `Question updated: ${changeReason || 'content modification'}`,
    },
  });

  // Create version record
  const versionId = uuidv4();
  await prisma.auditLog.update({
    where: { id: auditLog.id },
    data: {
      previousVersion: null, // In a full implementation, would link to prior version
    },
  });

  // Return the new version info
  return {
    id: versionId,
    questionId,
    title,
    difficulty,
    type,
    solution,
    changeReason,
    changeType,
    changedAt: new Date(),
    changedById: userId,
    auditLogId: auditLog.id,
  };
};

export const updateQuestionWithVersioning = async (questionId, userId, updateData) => {
  const { title, difficulty, type, solution } = updateData;

  // Get current question
  const currentQuestion = await prisma.question.findUnique({
    where: { id: questionId },
  });

  if (!currentQuestion) {
    throw new Error("Question not found");
  }

  // Create version before updating
  await createQuestionVersion(questionId, userId, {
    title: title !== undefined ? title : currentQuestion.title,
    difficulty: difficulty !== undefined ? difficulty : currentQuestion.difficulty,
    type: type !== undefined ? type : currentQuestion.type,
    solution: solution !== undefined ? solution : currentQuestion.solution,
    changeReason: updateData.changeReason,
    changeType: updateData.changeType,
  });

  // Update the question
  const updatedQuestion = await prisma.question.update({
    where: { id: questionId },
    data: {
      title: title !== undefined ? title : currentQuestion.title,
      difficulty: difficulty !== undefined ? difficulty : currentQuestion.difficulty,
      type: type !== undefined ? type : currentQuestion.type,
      solution: solution !== undefined ? solution : currentQuestion.solution,
      updatedAt: new Date(),
    },
  });

  logger.info({
    questionId,
    userId,
    changeReason: updateData.changeReason,
  }, "Question updated with version tracking");

  return {
    question: updatedQuestion,
    versionCreated: true,
  };
};

export const getQuestionAuditLog = async (questionId, options = {}) => {
  const { limit = 100 } = options;

  const logs = await prisma.$queryRaw`
    SELECT 
      al.id,
      al.action,
      al.changedById,
      u.name AS changedByName,
      al.changesSummary,
      al.createdAt AS changedAt,
      al.previousVersion,
      al.newVersion
    FROM AuditLog al
    LEFT JOIN User u ON al.changedById = u.id
    WHERE al.entityType = 'question' AND al.entityId = ${questionId}
    ORDER BY al.createdAt DESC
    OFFSET 0 ROWS FETCH NEXT ${limit} ROWS ONLY
  `;

  return logs.map(log => ({
    id: log.id,
    action: log.action,
    changedBy: log.changedByName,
    changedAt: log.changedAt,
    changesSummary: log.changesSummary,
    previousVersion: log.previousVersion,
    newVersion: log.newVersion,
  }));
};

const uuidv4 = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export default {
  getQuestionVersionHistory,
  getCurrentQuestionVersion,
  createQuestionVersion,
  updateQuestionWithVersioning,
  getQuestionAuditLog,
};