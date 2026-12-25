import fs from "node:fs";
import path from "node:path";

// Run from the project root: node ascend-content/scripts/approve-reviewed.mjs
const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "ascend-content");

const EXCLUDE = new Set([
  "PL-013",
  "TCS-011",
  "PCT-008", "PL-005",
  "PCT-009", "PL-003",
  "PCT-010", "PL-004",
  "PCT-017", "TCS-005",
]);

const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith(".json")) files.push(full);
  }
}
walk(path.join(CONTENT, "topic-wise"));
walk(path.join(CONTENT, "company-sheets"));

let approved = 0;
let skipped = 0;
const skippedList = [];

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(data.questions)) continue;
  for (const q of data.questions) {
    if (q.status === "APPROVED") { approved++; continue; }
    if (EXCLUDE.has(q.externalId)) { skipped++; skippedList.push(q.externalId); continue; }
    const hasTitle = typeof q.title === "string" && q.title.trim().length > 0;
    const hasSolution = typeof q.solution === "string" && q.solution.trim().length > 0;
    const options = Array.isArray(q.options) ? q.options : [];
    const correctCount = options.filter((o) => o && o.isCorrect === true).length;
    const hasOptions = options.length >= 2 && correctCount === 1;
    if (hasTitle && hasSolution && hasOptions) {
      q.status = "APPROVED";
      approved++;
    } else {
      skipped++;
      skippedList.push(q.externalId);
    }
  }
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

console.log(`Approved: ${approved}`);
console.log(`Skipped (left DRAFT): ${skipped}`);
console.log(`Skipped IDs: ${skippedList.join(", ")}`);