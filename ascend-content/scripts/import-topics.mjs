import fs from "node:fs";
import path from "node:path";
import prisma from "../../apps/api/src/db.js";

const root = path.resolve(process.cwd(), "ascend-content");
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "manifests", "topic-manifest.json"), "utf8"),
);

const report = {
  topicsCreated: 0,
  topicsUpdated: 0,
  subtopicsCreated: 0,
  subtopicsUpdated: 0,
  questionsImported: 0,
  optionsImported: 0,
  questionsSkippedExisting: 0,
  skippedDraftQuestions: 0,
  skippedRejectedQuestions: 0,
  rejectedRecords: 0,
  failedRelationships: [],
};

const invalidApprovedQuestion = (q) => {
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

for (const item of manifest.topics) {
  const filePath = path.join(root, item.file);
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  let topic = await prisma.topic.findUnique({ where: { title: data.topic } });
  if (!topic) {
    topic = await prisma.topic.create({
      data: { title: data.topic, description: `${data.category} - ${data.topic}` },
    });
    report.topicsCreated++;
  } else {
    report.topicsUpdated++;
  }

  const subtopicMap = new Map();
  for (const subtopicTitle of data.subtopics) {
    let subtopic = await prisma.subtopic.findFirst({
      where: { topicId: topic.id, title: subtopicTitle },
    });
    if (!subtopic) {
      subtopic = await prisma.subtopic.create({
        data: { title: subtopicTitle, description: subtopicTitle, topicId: topic.id },
      });
      report.subtopicsCreated++;
    } else {
      report.subtopicsUpdated++;
    }
    subtopicMap.set(subtopicTitle, subtopic);
  }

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

    const subtopic = subtopicMap.get(q.subtopic);
    if (!subtopic) {
      report.failedRelationships.push({ externalId: q.externalId, reason: "unknown subtopic" });
      report.rejectedRecords++;
      continue;
    }

    const invalidReason = invalidApprovedQuestion(q);
    if (invalidReason) {
      report.failedRelationships.push({ externalId: q.externalId, reason: invalidReason });
      report.rejectedRecords++;
      continue;
    }

    const existing = await prisma.question.findFirst({
      where: { title: q.title, subtopicId: subtopic.id },
    });
    if (existing) {
      report.questionsSkippedExisting++;
      continue;
    }

    const question = await prisma.question.create({
      data: {
        title: q.title,
        difficulty: q.difficulty,
        type: q.type,
        solution: q.solution,
        subtopicId: subtopic.id,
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
}

fs.writeFileSync(
  path.join(root, "reports", "import-report.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), ...report }, null, 2) + "\n",
);

console.log(JSON.stringify(report, null, 2));
await prisma.$disconnect();
