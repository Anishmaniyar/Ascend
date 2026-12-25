import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/db.js";

const PASSWORD = "DemoPass123!";
const PASSWORD_HASH = await bcrypt.hash(PASSWORD, 10);

const USERS = [
  { name: "Aarav Sharma", email: "demo.aarav@ascend.test", pattern: "high" },
  { name: "Priya Verma", email: "demo.priya@ascend.test", pattern: "quant" },
  { name: "Rohan Gupta", email: "demo.rohan@ascend.test", pattern: "logical" },
  { name: "Sneha Iyer", email: "demo.sneha@ascend.test", pattern: "verbal" },
  { name: "Karthik Nair", email: "demo.karthik@ascend.test", pattern: "highactivity" },
  { name: "Ananya Das", email: "demo.ananya@ascend.test", pattern: "improving" },
  { name: "Vikram Singh", email: "demo.vikram@ascend.test", pattern: "occasional" },
  { name: "Meera Joshi", email: "demo.meera@ascend.test", pattern: "contest" },
  { name: "Aditya Rao", email: "demo.aditya@ascend.test", pattern: "recent" },
  { name: "Kavya Menon", email: "demo.kavya@ascend.test", pattern: "moderate" },
  { name: "Rahul Khanna", email: "demo.rahul@ascend.test", pattern: "high" },
  { name: "Divya Pillai", email: "demo.divya@ascend.test", pattern: "quant" },
  { name: "Siddharth Jain", email: "demo.siddharth@ascend.test", pattern: "logical" },
  { name: "Pooja Reddy", email: "demo.pooja@ascend.test", pattern: "verbal" },
  { name: "Arjun Malhotra", email: "demo.arjun@ascend.test", pattern: "highactivity" },
  { name: "Neha Kapoor", email: "demo.neha@ascend.test", pattern: "improving" },
  { name: "Manish Tiwari", email: "demo.manish@ascend.test", pattern: "occasional" },
  { name: "Ishaan Bose", email: "demo.ishaan@ascend.test", pattern: "contest" },
  { name: "Tanvi Deshpande", email: "demo.tanvi@ascend.test", pattern: "recent" },
  { name: "Harsh Agarwal", email: "demo.harsh@ascend.test", pattern: "moderate" },
  { name: "Ritika Chatterjee", email: "demo.ritika@ascend.test", pattern: "high" },
  { name: "Nikhil Bansal", email: "demo.nikhil@ascend.test", pattern: "quant" },
  { name: "Shruti Mishra", email: "demo.shruti@ascend.test", pattern: "logical" },
  { name: "Varun Saxena", email: "demo.varun@ascend.test", pattern: "verbal" },
  { name: "Ankit Dubey", email: "demo.ankit@ascend.test", pattern: "moderate" },
];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

async function main() {
  const role = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!role) throw new Error("USER role not found; run seed-authorization first");

  // Create users
  const createdUsers = [];
  for (const u of USERS) {
    let user = await prisma.user.findUnique({ where: { email: u.email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: u.email,
          name: u.name,
          passwordHash: PASSWORD_HASH,
          roleId: role.id,
          currentStreak: rand(0, 12),
          longestStreak: rand(0, 20),
          xp: 0,
          totalXpEarned: 0,
        },
      });
      await prisma.profile.create({
        data: { userId: user.id, displayName: u.name, handle: u.email.split("@")[0].replace(".", "_") },
      });
    }
    createdUsers.push({ ...u, id: user.id });
  }
  console.log(`Users: ${createdUsers.length}`);

  // Fetch approved questions grouped by subtopic
  const subtopics = await prisma.subtopic.findMany({ include: { questions: { include: { options: true } } } });
  const subtopicsWithQs = subtopics.filter((s) => s.questions.length > 0);
  console.log(`Subtopics with questions: ${subtopicsWithQs.length}`);

  // Create practice sessions + attempts for each user based on pattern
  const intensity = { high: 6, quant: 4, logical: 4, verbal: 4, highactivity: 8, improving: 3, occasional: 1, contest: 2, recent: 2, moderate: 3 };
  for (const u of createdUsers) {
    const existingSessions = await prisma.practiceSession.count({ where: { userId: u.id } });
    if (existingSessions > 0) continue;
    const n = intensity[u.pattern] || 2;
    for (let i = 0; i < n; i++) {
      const st = subtopicsWithQs[rand(0, subtopicsWithQs.length - 1)];
      const qs = st.questions.slice(0, rand(3, 6));
      if (qs.length === 0) continue;
      const session = await prisma.practiceSession.create({
        data: { userId: u.id, subtopicId: st.id, mode: "PRACTICE", completed: true, completedAt: new Date() },
      });
      let correct = 0;
      for (const q of qs) {
        const correctOpt = q.options.find((o) => o.isCorrect);
        const pickCorrect = Math.random() < (u.pattern === "high" ? 0.9 : u.pattern === "improving" ? 0.5 + i * 0.1 : 0.65);
        const selected = pickCorrect ? correctOpt : q.options[rand(0, q.options.length - 1)];
        await prisma.attempt.create({
          data: { userId: u.id, sessionId: session.id, questionId: q.id, selectedOptionId: selected.id, isCorrect: selected.id === correctOpt.id },
        });
        if (selected.id === correctOpt.id) correct++;
      }
      // XP award
      const xp = correct * 10;
      await prisma.user.update({ where: { id: u.id }, data: { xp: { increment: xp }, totalXpEarned: { increment: xp } } });
      await prisma.xPLedger.create({ data: { userId: u.id, delta: xp, reason: "session_complete", source: "practice", sessionId: session.id } });
    }
  }
  console.log("Practice sessions created");

  // Create a weekly contest
  const now = new Date();
  const start = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const end = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);
  let contest = await prisma.contest.findFirst({ where: { title: "Weekly Aptitude Challenge" } });
  if (!contest) {
    contest = await prisma.contest.create({
      data: { title: "Weekly Aptitude Challenge", description: "Weekly contest for demo users", type: "WEEKLY", difficulty: "MEDIUM", startsAt: start, endsAt: end, durationMin: 60, totalQuestions: 10 },
    });
  }
  // Link 10 questions
  const contestQs = await prisma.question.findMany({ take: 10 });
  for (const q of contestQs) {
    await prisma.contestQuestion.upsert({
      where: { contestId_questionId: { contestId: contest.id, questionId: q.id } },
      update: {},
      create: { contestId: contest.id, questionId: q.id },
    });
  }
  // Register contest-focused and high users
  const contestants = createdUsers.filter((u) => u.pattern === "contest" || u.pattern === "high");
  for (const u of contestants) {
    await prisma.contestRegistration.upsert({
      where: { contestId_userId: { contestId: contest.id, userId: u.id } },
      update: {},
      create: { contestId: contest.id, userId: u.id },
    });
  }
  console.log(`Contest registrations: ${contestants.length}`);

  // Create discussions
  const discussionTitles = [
    "How to improve speed in Simplification?",
    "Best resources for Percentage problems",
    "Tips for timed tests",
    "Company-specific prep strategies",
    "Doubt: successive discounts formula",
  ];
  for (let i = 0; i < discussionTitles.length; i++) {
    const author = createdUsers[i % createdUsers.length];
    let disc = await prisma.discussion.findFirst({ where: { title: discussionTitles[i] } });
    if (!disc) {
      disc = await prisma.discussion.create({ data: { title: discussionTitles[i], content: "Sharing tips and asking for advice.", tag: "general", userId: author.id } });
      // comments
      for (let c = 0; c < 3; c++) {
        const commenter = createdUsers[(i + c + 1) % createdUsers.length];
        const comment = await prisma.comment.create({ data: { content: "Great point, thanks for sharing!", discussionId: disc.id, userId: commenter.id } });
        if (c === 0) {
          await prisma.reply.create({ data: { content: "Agreed!", commentId: comment.id, userId: createdUsers[(i + 2) % createdUsers.length].id } });
        }
      }
      // likes
      for (let l = 0; l < 5; l++) {
        const liker = createdUsers[(i + l + 3) % createdUsers.length];
        await prisma.discussionLike.upsert({ where: { discussionId_userId: { discussionId: disc.id, userId: liker.id } }, update: {}, create: { discussionId: disc.id, userId: liker.id } });
      }
    }
  }
  console.log("Discussions created");

  console.log("Demo seeding complete");
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });