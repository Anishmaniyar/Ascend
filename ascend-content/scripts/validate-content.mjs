import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "ascend-content");
const errors = [];
const warnings = [];

function checkFile(filePath, kind) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (e) {
    errors.push(`${filePath}: invalid JSON (${e.message})`);
    return;
  }

  if (kind === "topic") {
    if (!data.topic || !data.category || !Array.isArray(data.subtopics) || !Array.isArray(data.questions)) {
      errors.push(`${filePath}: missing topic, category, subtopics, or questions`);
      return;
    }
    const seenIds = new Set();
    const seenTitles = new Set();
    for (const q of data.questions) {
      if (!q.externalId || !q.subtopic || !q.title || !q.difficulty || !q.type || !q.solution || !q.status) {
        errors.push(`${filePath}: question missing required fields (${q.externalId || "unknown"})`);
      }
      if (seenIds.has(q.externalId)) errors.push(`${filePath}: duplicate externalId ${q.externalId}`);
      seenIds.add(q.externalId);
      if (seenTitles.has(q.title)) warnings.push(`${filePath}: duplicate question title (${q.externalId})`);
      seenTitles.add(q.title);
      if (!["EASY", "MEDIUM", "HARD"].includes(q.difficulty)) errors.push(`${filePath}: invalid difficulty (${q.externalId})`);
      if (!["MCQ", "NUMERIC"].includes(q.type)) errors.push(`${filePath}: invalid type (${q.externalId})`);
      if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`${filePath}: question must have 4 options (${q.externalId})`);
      const correct = (q.options || []).filter((o) => o.isCorrect);
      if (correct.length !== 1) errors.push(`${filePath}: exactly one correct option required (${q.externalId})`);
      if (!q.options?.some((o) => o.id === q.correctOptionId)) errors.push(`${filePath}: correctOptionId not found (${q.externalId})`);
      if (!q.solution || q.solution.length < 20) errors.push(`${filePath}: solution too short (${q.externalId})`);
      if (!data.subtopics.includes(q.subtopic)) errors.push(`${filePath}: unknown subtopic (${q.externalId})`);
    }
  } else {
    if (!data.company || !data.sheetTitle || !Array.isArray(data.assessmentSections) || !Array.isArray(data.questions)) {
      errors.push(`${filePath}: missing company, sheetTitle, assessmentSections, or questions`);
      return;
    }
    const seenIds = new Set();
    const seenTitles = new Set();
    for (const q of data.questions) {
      if (!q.externalId || !q.assessmentSection || !q.title || !q.difficulty || !q.type || !q.solution || !q.status) {
        errors.push(`${filePath}: question missing required fields (${q.externalId || "unknown"})`);
      }
      if (seenIds.has(q.externalId)) errors.push(`${filePath}: duplicate externalId ${q.externalId}`);
      seenIds.add(q.externalId);
      if (seenTitles.has(q.title)) warnings.push(`${filePath}: duplicate question title (${q.externalId})`);
      seenTitles.add(q.title);
      if (!["EASY", "MEDIUM", "HARD"].includes(q.difficulty)) errors.push(`${filePath}: invalid difficulty (${q.externalId})`);
      if (!["MCQ", "NUMERIC"].includes(q.type)) errors.push(`${filePath}: invalid type (${q.externalId})`);
      if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`${filePath}: question must have 4 options (${q.externalId})`);
      const correct = (q.options || []).filter((o) => o.isCorrect);
      if (correct.length !== 1) errors.push(`${filePath}: exactly one correct option required (${q.externalId})`);
      if (!q.options?.some((o) => o.id === q.correctOptionId)) errors.push(`${filePath}: correctOptionId not found (${q.externalId})`);
      if (!data.assessmentSections.includes(q.assessmentSection)) errors.push(`${filePath}: unknown assessment section (${q.externalId})`);
    }
  }
}

function walk(dir, kind) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, kind);
    else if (entry.name.endsWith(".json")) checkFile(full, kind);
  }
}

walk(path.join(root, "topic-wise"), "topic");
walk(path.join(root, "company-sheets"), "company");

console.log(JSON.stringify({ errors, warnings, errorCount: errors.length, warningCount: warnings.length }, null, 2));
if (errors.length) process.exitCode = 1;
