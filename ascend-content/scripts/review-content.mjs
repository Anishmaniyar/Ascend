import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.cwd(), "ascend-content");

const readManifest = (name) =>
  JSON.parse(fs.readFileSync(path.join(root, "manifests", name), "utf8"));

const topicManifest = readManifest("topic-manifest.json");
const companyManifest = readManifest("company-manifest.json");

const records = [];

for (const item of topicManifest.topics) {
  const data = JSON.parse(fs.readFileSync(path.join(root, item.file), "utf8"));
  for (const q of data.questions) {
    records.push({
      kind: "topic",
      sourceFile: item.file,
      group: data.topic,
      section: q.subtopic,
      category: data.category,
      allowedSections: data.subtopics,
      ...q,
    });
  }
}

for (const item of companyManifest.companies) {
  const data = JSON.parse(fs.readFileSync(path.join(root, item.file), "utf8"));
  for (const q of data.questions) {
    records.push({
      kind: "company",
      sourceFile: item.file,
      group: data.company,
      section: q.assessmentSection,
      sheetTitle: data.sheetTitle,
      allowedSections: data.assessmentSections,
      ...q,
    });
  }
}

const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const jaccard = (a, b) => {
  let intersection = 0;
  for (const t of a) if (b.has(t)) intersection++;
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
};

const issueOf = (q) => {
  const issues = [];
  if (!q.solution || String(q.solution).trim().length < 20) {
    issues.push("missing-explanation");
  }
  if (!Array.isArray(q.options) || q.options.length !== 4) {
    issues.push("option-count");
  }
  if (!Array.isArray(q.options) || q.options.some((o) => !o?.id || !String(o.text || "").trim())) {
    issues.push("empty-option");
  }
  if (Array.isArray(q.options)) {
    const texts = q.options.map((o) => normalize(o?.text || ""));
    if (new Set(texts).size !== texts.length) issues.push("duplicate-option-text");
    const correct = q.options.filter((o) => o?.isCorrect);
    const marked = q.options.find((o) => o?.id === q.correctOptionId);
    if (correct.length !== 1) {
      issues.push("correct-option-count");
    } else if (!marked || !marked.isCorrect) {
      issues.push("correct-option-id-mismatch");
    }
  } else {
    issues.push("correct-option-count");
  }
  if (!q.title || String(q.title).trim().length < 10) issues.push("short-title");
  if (!["EASY", "MEDIUM", "HARD"].includes(q.difficulty)) issues.push("invalid-difficulty");
  if (!["MCQ", "NUMERIC"].includes(q.type)) issues.push("invalid-type");
  if (!Array.isArray(q.allowedSections) || !q.allowedSections.includes(q.section)) {
    issues.push("unknown-section");
  }
  if (!["DRAFT", "REVIEWED", "APPROVED", "REJECTED"].includes(q.status)) {
    issues.push("invalid-status");
  }
  return issues;
};

const withIssues = records.map((q) => ({ ...q, issues: issueOf(q) }));

const countBy = (items, keyFn) => {
  const out = {};
  for (const item of items) {
    const key = keyFn(item);
    out[key] = (out[key] || 0) + 1;
  }
  return out;
};

const duplicateGroups = (items) => {
  const byKey = new Map();
  for (const q of items) {
    const key = normalize(q.title || "");
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(q);
  }
  return [...byKey.entries()]
    .filter(([, group]) => group.length > 1)
    .map(([key, group]) => ({
      normalizedTitle: key,
      count: group.length,
      externalIds: group.map((q) => q.externalId),
      sourceFiles: [...new Set(group.map((q) => q.sourceFile))],
      groups: [...new Set(group.map((q) => q.group))],
    }));
};

const exactDuplicates = duplicateGroups(withIssues);

const words = (text) => normalize(text).split(" ").filter(Boolean);
const bigrams = (text) => {
  const w = words(text);
  const set = new Set();
  for (let i = 0; i < w.length - 1; i++) set.add(`${w[i]} ${w[i + 1]}`);
  return set;
};
const bag = (text) => {
  const map = new Map();
  for (const w of words(text)) map.set(w, (map.get(w) || 0) + 1);
  return map;
};
const bagCosine = (a, b) => {
  const A = bag(a);
  const B = bag(b);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (const [k, v] of A) {
    na += v * v;
    dot += v * (B.get(k) || 0);
  }
  for (const v of B.values()) nb += v * v;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
};
const numericSignature = (text) =>
  words(text)
    .filter((w) => /^\d+$/.test(w))
    .sort()
    .join(",");

const nearDuplicates = [];
for (let i = 0; i < withIssues.length; i++) {
  for (let j = i + 1; j < withIssues.length; j++) {
    const a = withIssues[i];
    const b = withIssues[j];
    if (normalize(a.title) === normalize(b.title)) continue;
    const bigramScore = jaccard(bigrams(a.title), bigrams(b.title));
    const cosine = bagCosine(a.title, b.title);
    const sameNumbers = numericSignature(a.title) === numericSignature(b.title);
    const orderInsensitiveMatch = sameNumbers && cosine >= 0.9;
    const score = orderInsensitiveMatch ? cosine : bigramScore;
    if (bigramScore >= 0.75 || orderInsensitiveMatch) {
      nearDuplicates.push({
        score: Number(score.toFixed(3)),
        method: orderInsensitiveMatch ? "same-numbers + bag cosine" : "word-bigram Jaccard",
        a: { externalId: a.externalId, title: a.title, group: a.group, kind: a.kind },
        b: { externalId: b.externalId, title: b.title, group: b.group, kind: b.kind },
      });
    }
  }
}
nearDuplicates.sort((x, y) => y.score - x.score);

const topicQuestions = withIssues.filter((q) => q.kind === "topic");
const companyQuestions = withIssues.filter((q) => q.kind === "company");

const issueSummary = (items) => {
  const groups = {};
  for (const q of items) {
    for (const issue of q.issues) {
      if (!groups[issue]) groups[issue] = [];
      groups[issue].push(q.externalId);
    }
  }
  return groups;
};

const structuralIssues = {
  topic: issueSummary(topicQuestions),
  company: issueSummary(companyQuestions),
};

const flagged = withIssues.filter(
  (q) => q.issues.length > 0 || q.status !== "APPROVED",
);

const summary = {
  generatedAt: new Date().toISOString(),
  totals: {
    topicFiles: topicManifest.topics.length,
    companyFiles: companyManifest.companies.length,
    topicQuestions: topicQuestions.length,
    companyQuestions: companyQuestions.length,
    totalQuestions: withIssues.length,
  },
  status: {
    topic: countBy(topicQuestions, (q) => q.status),
    company: countBy(companyQuestions, (q) => q.status),
    combined: countBy(withIssues, (q) => q.status),
  },
  difficulty: {
    topic: countBy(topicQuestions, (q) => q.difficulty),
    company: countBy(companyQuestions, (q) => q.difficulty),
    combined: countBy(withIssues, (q) => q.difficulty),
  },
  questionsByTopic: Object.fromEntries(
    Object.entries(
      topicQuestions.reduce((acc, q) => {
        acc[q.group] = acc[q.group] || { subtopics: 0, questions: 0 };
        return acc;
      }, {}),
    ).map(([topic]) => [
      topic,
      {
        questions: topicQuestions.filter((q) => q.group === topic).length,
        byDifficulty: countBy(
          topicQuestions.filter((q) => q.group === topic),
          (q) => q.difficulty,
        ),
      },
    ]),
  ),
  questionsByCompany: Object.fromEntries(
    Object.entries(
      companyQuestions.reduce((acc, q) => {
        acc[q.group] = acc[q.group] || true;
        return acc;
      }, {}),
    ).map(([company]) => [
      company,
      {
        questions: companyQuestions.filter((q) => q.group === company).length,
        byDifficulty: countBy(
          companyQuestions.filter((q) => q.group === company),
          (q) => q.difficulty,
        ),
        bySection: countBy(
          companyQuestions.filter((q) => q.group === company),
          (q) => q.section,
        ),
      },
    ]),
  ),
  structuralIssues,
  exactDuplicates,
  nearDuplicates,
  manualReviewCount: flagged.length,
  manualReview: flagged.map((q) => ({
    externalId: q.externalId,
    kind: q.kind,
    group: q.group,
    section: q.section,
    status: q.status,
    issues: q.issues,
    sourceFile: q.sourceFile,
  })),
  approvalPolicy: {
    automaticApproval: false,
    recommendation:
      "Review questions individually in source files, set status to REVIEWED after content review, then APPROVED only after sign-off. Importers must continue to import only APPROVED records. All records are currently DRAFT; none should be bulk-approved.",
  },
};

const reportsDir = path.join(root, "reports");
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(
  path.join(reportsDir, "content-review-report.json"),
  JSON.stringify(summary, null, 2) + "\n",
);

const lines = [];
lines.push("# Ascend Content Review Report");
lines.push("");
lines.push(`Generated: ${summary.generatedAt}`);
lines.push("");
lines.push("All records are reviewed from source JSON files; this report does not modify content status.");
lines.push("");
lines.push("## Totals");
lines.push("");
lines.push(`- Topic question files: ${summary.totals.topicFiles}`);
lines.push(`- Company sheet files: ${summary.totals.companyFiles}`);
lines.push(`- Topic questions: ${summary.totals.topicQuestions}`);
lines.push(`- Company questions: ${summary.totals.companyQuestions}`);
lines.push(`- Total questions: ${summary.totals.totalQuestions}`);
lines.push("");
lines.push("## Status");
lines.push("");
lines.push("| Scope | DRAFT | REVIEWED | APPROVED | REJECTED |");
lines.push("|---|---|---|---|---|");
for (const [scope, counts] of Object.entries(summary.status)) {
  lines.push(
    `| ${scope} | ${counts.DRAFT || 0} | ${counts.REVIEWED || 0} | ${counts.APPROVED || 0} | ${counts.REJECTED || 0} |`,
  );
}
lines.push("");
lines.push("## Difficulty");
lines.push("");
lines.push("| Scope | EASY | MEDIUM | HARD |");
lines.push("|---|---|---|---|");
for (const [scope, counts] of Object.entries(summary.difficulty)) {
  lines.push(`| ${scope} | ${counts.EASY || 0} | ${counts.MEDIUM || 0} | ${counts.HARD || 0} |`);
}
lines.push("");
lines.push("## Questions by topic");
lines.push("");
lines.push("| Topic | Questions | EASY | MEDIUM | HARD |");
lines.push("|---|---|---|---|---|");
for (const [topic, info] of Object.entries(summary.questionsByTopic)) {
  const d = info.byDifficulty;
  lines.push(`| ${topic} | ${info.questions} | ${d.EASY || 0} | ${d.MEDIUM || 0} | ${d.HARD || 0} |`);
}
lines.push("");
lines.push("## Questions by company");
lines.push("");
lines.push("| Company | Questions | EASY | MEDIUM | HARD | Sections |");
lines.push("|---|---|---|---|---|---|");
for (const [company, info] of Object.entries(summary.questionsByCompany)) {
  const d = info.byDifficulty;
  const sections = Object.entries(info.bySection)
    .map(([name, count]) => `${name} (${count})`)
    .join("; ");
  lines.push(`| ${company} | ${info.questions} | ${d.EASY || 0} | ${d.MEDIUM || 0} | ${d.HARD || 0} | ${sections} |`);
}
lines.push("");
lines.push("## Structural checks");
lines.push("");
let anyIssue = false;
for (const [scope, groups] of Object.entries(structuralIssues)) {
  for (const [issue, ids] of Object.entries(groups)) {
    anyIssue = true;
    lines.push(`- ${scope}: \`${issue}\` — ${ids.length} question(s): ${ids.join(", ")}`);
  }
}
if (!anyIssue) lines.push("- No structural issues detected.");
lines.push("");
lines.push("## Duplicate and near-duplicate questions");
lines.push("");
if (exactDuplicates.length === 0) {
  lines.push("- Exact duplicate titles: none.");
} else {
  lines.push("### Exact duplicate titles");
  lines.push("");
  for (const group of exactDuplicates) {
    lines.push(
      `- "${group.normalizedTitle}" — ${group.count} records: ${group.externalIds.join(", ")} (${group.sourceFiles.join(", ")})`,
    );
  }
}
lines.push("");
if (nearDuplicates.length === 0) {
  lines.push("- Near-duplicate pairs (word-bigram Jaccard >= 0.75, or same numbers + bag cosine >= 0.9): none.");
} else {
  lines.push("### Near-duplicate pairs (word-bigram Jaccard >= 0.75, or same numbers + bag cosine >= 0.9)");
  lines.push("");
  for (const pair of nearDuplicates) {
    lines.push(
      `- ${pair.score} [${pair.method}]: ${pair.a.externalId} (${pair.a.group}) ↔ ${pair.b.externalId} (${pair.b.group}) — "${pair.a.title}" / "${pair.b.title}"`,
    );
  }
}
lines.push("");
lines.push("## Manual review");
lines.push("");
lines.push(`Questions requiring manual review before approval: **${summary.manualReviewCount}** of ${summary.totals.totalQuestions}.`);
lines.push("");
lines.push("Every record is currently DRAFT, so every record requires manual review regardless of structural flags.");
lines.push("");
lines.push("## Recommended safe approval workflow");
lines.push("");
lines.push("1. Reviewer opens the source file and verifies the question, options, correct answer, and explanation.");
lines.push("2. Set `status` to `REVIEWED` in the source JSON after content review.");
lines.push("3. A second reviewer verifies and sets `status` to `APPROVED` (or `REJECTED`).");
lines.push("4. Run `node ascend-content/scripts/validate-content.mjs`.");
lines.push("5. Run `node ascend-content/scripts/import-topics.mjs` and `node ascend-content/scripts/import-company-sheets.mjs`.");
lines.push("6. Only `APPROVED` questions are imported; `DRAFT`, `REVIEWED`, and `REJECTED` records remain excluded.");
lines.push("7. Never bulk-change every DRAFT to APPROVED to populate the frontend.");
lines.push("");
lines.push("## Machine-readable report");
lines.push("");
lines.push("Full per-question flags and counts: `ascend-content/reports/content-review-report.json`.");
lines.push("");

fs.writeFileSync(
  path.join(reportsDir, "content-review-report.md"),
  lines.join("\n"),
);

console.log(
  JSON.stringify(
    {
      totals: summary.totals,
      status: summary.status,
      difficulty: summary.difficulty,
      structuralIssues: Object.fromEntries(
        Object.entries(structuralIssues).map(([scope, groups]) => [
          scope,
          Object.fromEntries(Object.entries(groups).map(([issue, ids]) => [issue, ids.length])),
        ]),
      ),
      exactDuplicates: exactDuplicates.length,
      nearDuplicates: nearDuplicates.length,
      manualReviewCount: summary.manualReviewCount,
    },
    null,
    2,
  ),
);
