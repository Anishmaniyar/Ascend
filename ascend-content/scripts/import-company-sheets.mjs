import fs from "node:fs";
import path from "node:path";
import prisma from "../../apps/api/src/db.js";

const root = path.resolve(process.cwd(), "ascend-content");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifests", "company-manifest.json"), "utf8"),
);

const COMPANY_TOPIC_TITLE = "Company Sheets";

const report = {
  topicCreated: false,
  topicReused: false,
  subtopicsCreated: 0,
  subtopicsReused: 0,
  sheetsCreated: 0,
  sheetsUpdated: 0,
  sheetQuestionsLinked: 0,
  sheetQuestionsSkippedExisting: 0,
  questionsImported: 0,
  questionsSkippedExisting: 0,
  optionsImported: 0,
  skippedDraftQuestions: 0,
  skippedRejectedQuestions: 0,
  rejectedRecords: 0,
  failedRelationships: [],
};

const invalidApprovedQuestion = (q, data) => {
  if (!data.assessmentSections.includes(q.assessmentSection)) {
    return "unknown assessment section";
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    return "approved question must have exactly 4 options";
  }
  const correct = q.options.filter((option) => option.isCorrect);
  if (correct.length !== 1) {
    return "approved question must have exactly one correct option";
  }
  if (!q.options.some((option) => option.id === q.correctOptionId && option.isCorrect)) {
    return "correctOptionId does not match the correct option";
  }
  if (!q.solution || String(q.solution).trim().length < 20) {
    return "solution is missing or too short";
  }
  return null;
};

const parseDuration = (value) => {
  if (!value || typeof value !== "string") return 0;
  const parts = value.split(":").map((part) => Number(part));
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
};

const formatDuration = (totalSeconds) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.round(totalSeconds % 60);
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
};

const sheetDifficulty = (questions) => {
  const weight = { EASY: 1, MEDIUM: 2, HARD: 3 };
  if (questions.length === 0) return "MEDIUM";
  const average =
    questions.reduce((sum, q) => sum + (weight[q.difficulty] || 2), 0) /
    questions.length;
  if (average <= 1.5) return "EASY";
  if (average > 2.5) return "HARD";
  return "MEDIUM";
};

let companyTopic = null;
const sectionSubtopicCache = new Map();

const ensureCompanyTopic = async () => {
  if (companyTopic) return companyTopic;
  companyTopic = await prisma.topic.findUnique({ where: { title: COMPANY_TOPIC_TITLE } });
  if (companyTopic) {
    report.topicReused = true;
  } else {
    companyTopic = await prisma.topic.create({
      data: {
        title: COMPANY_TOPIC_TITLE,
        description:
          "Company-specific practice questions linked to company sheets by the content importer",
      },
    });
    report.topicCreated = true;
  }
  return companyTopic;
};

const ensureSubtopic = async (company) => {
  if (sectionSubtopicCache.has(company)) return sectionSubtopicCache.get(company);
  const topic = await ensureCompanyTopic();
  let subtopic = await prisma.subtopic.findFirst({
    where: { topicId: topic.id, title: company },
  });
  if (subtopic) {
    report.subtopicsReused++;
  } else {
    subtopic = await prisma.subtopic.create({
      data: {
        title: company,
        description: `Company-specific questions for ${company}`,
        topicId: topic.id,
      },
    });
    report.subtopicsCreated++;
  }
  sectionSubtopicCache.set(company, subtopic);
  return subtopic;
};

for (const item of manifest.companies) {
  const data = JSON.parse(fs.readFileSync(path.join(root, item.file), "utf8"));
  const approved = [];

  for (const q of data.questions) {
    if (q.status === "DRAFT") {
      report.skippedDraftQuestions++;
      continue;
    }
    if (q.status === "REJECTED") {
      report.skippedRejectedQuestions++;
      continue;
    }
    if (q.status !== "APPROVED") {
      report.rejectedRecords++;
      continue;
    }
    const invalidReason = invalidApprovedQuestion(q, data);
    if (invalidReason) {
      report.failedRelationships.push({
        company: data.company,
        externalId: q.externalId,
        reason: invalidReason,
      });
      report.rejectedRecords++;
      continue;
    }
    approved.push(q);
  }

  if (approved.length === 0) continue;

  const subtopic = await ensureSubtopic(data.company);
  const questionIds = [];

  for (const q of approved) {
    let question = await prisma.question.findFirst({
      where: {
        title: q.title,
        subtopicId: subtopic.id,
        companyName: data.company,
      },
    });
    if (question) {
      report.questionsSkippedExisting++;
    } else {
      question = await prisma.question.create({
        data: {
          title: q.title,
          difficulty: q.difficulty,
          type: q.type,
          solution: q.solution,
          subtopicId: subtopic.id,
          companyName: data.company,
        },
      });
      report.questionsImported++;
      for (const option of q.options) {
        await prisma.option.create({
          data: {
            text: option.text,
            isCorrect: option.isCorrect,
            questionId: question.id,
          },
        });
        report.optionsImported++;
      }
    }
    questionIds.push(question.id);
  }

  const sheetData = {
    title: data.sheetTitle,
    description: data.description,
    companyName: data.company,
    difficulty: sheetDifficulty(approved),
    estimatedTime: formatDuration(
      approved.reduce((sum, q) => sum + parseDuration(q.estimatedTime), 0),
    ),
  };

  let sheet = await prisma.sheet.findFirst({
    where: { title: data.sheetTitle, companyName: data.company },
  });
  if (sheet) {
    sheet = await prisma.sheet.update({
      where: { id: sheet.id },
      data: sheetData,
    });
    report.sheetsUpdated++;
  } else {
    sheet = await prisma.sheet.create({ data: sheetData });
    report.sheetsCreated++;
  }

  for (const questionId of questionIds) {
    const existingLink = await prisma.sheetQuestion.findUnique({
      where: {
        sheetId_questionId: { sheetId: sheet.id, questionId },
      },
    });
    if (existingLink) {
      report.sheetQuestionsSkippedExisting++;
    } else {
      await prisma.sheetQuestion.create({
        data: { sheetId: sheet.id, questionId },
      });
      report.sheetQuestionsLinked++;
    }
  }
}

fs.writeFileSync(
  path.join(root, "reports", "company-import-report.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), ...report }, null, 2) + "\n",
);

console.log(JSON.stringify(report, null, 2));
await prisma.$disconnect();
