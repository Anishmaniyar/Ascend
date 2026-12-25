import "dotenv/config";
import prisma from "../src/db.js";

const baseUrl = process.env.PROD_API_URL || process.env.API_BASE_URL;

const fail = (msg) => { console.error(`FAIL: ${msg}`); process.exitCode = 1; };

async function main() {
  console.log("Production verification starting (credentials are not printed).");

  // 1. Database connectivity + migration check
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log("OK: database reachable");
  } catch (e) {
    fail(`database unreachable: ${e?.message}`);
    return;
  }

  const hasPasswordHash = await prisma.$queryRaw`
    SELECT column_name FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'password_hash'
  `;
  if (!Array.isArray(hasPasswordHash) || hasPasswordHash.length === 0) {
    fail("users.password_hash column missing; apply migration 20261225000000_add_password_auth");
  } else {
    console.log("OK: users.password_hash column present");
  }

  const counts = {
    users: await prisma.user.count(),
    topics: await prisma.topic.count(),
    questions: await prisma.question.count(),
    sheets: await prisma.sheet.count(),
    sheetQuestions: await prisma.sheetQuestion.count(),
    practiceSessions: await prisma.practiceSession.count(),
    discussions: await prisma.discussion.count(),
    contests: await prisma.contest.count(),
  };
  console.log("Counts:", JSON.stringify(counts));

  // 2. HTTP checks (optional, if PROD_API_URL set)
  if (baseUrl) {
    const health = await fetch(`${baseUrl}/health/ready`).then((r) => r.status).catch(() => "ERR");
    console.log(`Health ready: ${health}`);
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: process.env.PROD_TEST_EMAIL, password: process.env.PROD_TEST_PASSWORD }),
    }).then(async (r) => ({ status: r.status, body: await r.text() })).catch((e) => ({ status: "ERR", body: e?.message }));
    console.log(`Login status: ${loginRes.status}`);
  } else {
    console.log("Skip HTTP checks: PROD_API_URL not set.");
  }

  await prisma.$disconnect();
  console.log("Production verification finished.");
}

main().catch((e) => { console.error(e?.message); process.exit(1); });