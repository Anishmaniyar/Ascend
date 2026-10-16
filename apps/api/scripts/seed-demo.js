// Demo curriculum seed: 2 topics x 2 subtopics x 5 MCQ questions + 2 sheets.
// Idempotent: safe to re-run (upserts by title, skips existing questions).
// Also removes leftover test fixtures (authtest-*/contenttest-*/profiletest-*).
//
// Usage: node scripts/seed-demo.js
import "dotenv/config";
import prisma from "../src/db.js";

const DEMO = [
  {
    title: "Quantitative Aptitude",
    description: "Numbers, ratios and speed — the core of aptitude tests.",
    subtopics: [
      {
        title: "Percentages & Ratios",
        description: "Percentage change, ratios and proportions.",
        questions: [
          {
            title: "If 40% of a number is 120, what is the number?",
            difficulty: "EASY",
            solution: "40% = 120 → 1% = 3 → 100% = 300.",
            options: ["240", "280", "300", "320"],
            answer: 2,
          },
          {
            title: "A : B = 2 : 3 and B : C = 4 : 5. What is A : C?",
            difficulty: "MEDIUM",
            solution: "A:B = 8:12, B:C = 12:15 → A:C = 8:15.",
            options: ["8 : 15", "2 : 5", "8 : 12", "3 : 5"],
            answer: 0,
          },
          {
            title: "A shirt costs ₹800 after a 20% discount. What was the marked price?",
            difficulty: "EASY",
            solution: "80% = 800 → 100% = 1000.",
            options: ["₹960", "₹1000", "₹960", "₹1100"],
            answer: 1,
          },
          {
            title: "If x is 25% more than y, then y is what percent less than x?",
            difficulty: "MEDIUM",
            solution: "x = 1.25y → y = 0.8x → 20% less.",
            options: ["25%", "20%", "22.5%", "15%"],
            answer: 1,
          },
          {
            title: "Two numbers are in ratio 5 : 7. If each is increased by 10, the ratio becomes 3 : 4. Find the smaller number.",
            difficulty: "HARD",
            solution: "(5k+10)/(7k+10) = 3/4 → 20k+40 = 21k+30 → k = 10 → smaller = 50.",
            options: ["40", "50", "60", "70"],
            answer: 1,
          },
        ],
      },
      {
        title: "Time, Speed & Distance",
        description: "Speed, trains, boats and relative motion.",
        questions: [
          {
            title: "A car travels 240 km in 4 hours. What is its average speed?",
            difficulty: "EASY",
            solution: "Speed = 240 / 4 = 60 km/h.",
            options: ["50 km/h", "60 km/h", "70 km/h", "80 km/h"],
            answer: 1,
          },
          {
            title: "A train 180 m long crosses a pole in 9 seconds. What is its speed in km/h?",
            difficulty: "MEDIUM",
            solution: "180/9 = 20 m/s = 20 × 18/5 = 72 km/h.",
            options: ["60 km/h", "66 km/h", "72 km/h", "80 km/h"],
            answer: 2,
          },
          {
            title: "Walking at 3/4 of usual speed, a person is 20 minutes late. What is the usual time?",
            difficulty: "HARD",
            solution: "Time scales by 4/3 → extra 1/3 = 20 min → usual = 60 min.",
            options: ["45 min", "60 min", "75 min", "80 min"],
            answer: 1,
          },
          {
            title: "A boat goes 24 km downstream in 2 hours and returns in 3 hours. Find the speed of the stream.",
            difficulty: "MEDIUM",
            solution: "Down = 12, up = 8 → stream = (12 − 8)/2 = 2 km/h.",
            options: ["2 km/h", "3 km/h", "4 km/h", "2.5 km/h"],
            answer: 0,
          },
          {
            title: "Two trains start 300 km apart towards each other at 60 km/h and 40 km/h. After how long do they meet?",
            difficulty: "EASY",
            solution: "Relative speed = 100 km/h → 300/100 = 3 hours.",
            options: ["2 hours", "2.5 hours", "3 hours", "3.5 hours"],
            answer: 2,
          },
        ],
      },
    ],
  },
  {
    title: "Logical Reasoning",
    description: "Relations, codes and series — think step by step.",
    subtopics: [
      {
        title: "Blood Relations",
        description: "Family trees and coded relations.",
        questions: [
          {
            title: "A is B's brother. B is C's mother. How is A related to C?",
            difficulty: "EASY",
            solution: "A and B are siblings; B is C's mother → A is C's uncle.",
            options: ["Father", "Uncle", "Brother", "Grandfather"],
            answer: 1,
          },
          {
            title: "Pointing to a photo, Ravi says: 'She is the daughter of my grandfather's only son.' Who is she?",
            difficulty: "MEDIUM",
            solution: "Grandfather's only son = Ravi's father → his daughter = Ravi's sister.",
            options: ["Mother", "Sister", "Aunt", "Cousin"],
            answer: 1,
          },
          {
            title: "P × Q means P is the father of Q. P + Q means P is the sister of Q. What does A + B × C mean?",
            difficulty: "HARD",
            solution: "A is B's sister; B is C's father → A is C's aunt.",
            options: ["Mother", "Aunt", "Sister", "Grandmother"],
            answer: 1,
          },
          {
            title: "X is Y's wife and Z is X's son. How is Z related to Y?",
            difficulty: "EASY",
            solution: "Z is the son of Y's wife → Z is Y's son.",
            options: ["Son", "Nephew", "Brother", "Father"],
            answer: 0,
          },
          {
            title: "A family has 2 fathers, 2 sons and 1 grandson. What is the minimum number of people?",
            difficulty: "MEDIUM",
            solution: "Grandfather → father → son = 3 people covering all roles.",
            options: ["5", "4", "3", "6"],
            answer: 2,
          },
        ],
      },
      {
        title: "Coding-Decoding",
        description: "Letter shifts, substitutions and number codes.",
        questions: [
          {
            title: "If CAT is coded as DBU, how is DOG coded?",
            difficulty: "EASY",
            solution: "Each letter +1: D→E, O→P, G→H → EPH.",
            options: ["EPH", "DPH", "EPI", "FOH"],
            answer: 0,
          },
          {
            title: "If 1 = MONDAY and 7 = SUNDAY in a code, what does 4 stand for?",
            difficulty: "EASY",
            solution: "Days numbered from Monday: 4 = Thursday.",
            options: ["Wednesday", "Thursday", "Friday", "Tuesday"],
            answer: 1,
          },
          {
            title: "If WATER = 67 and FIRE = 38 (A=1…Z=26 sums), what is EARTH?",
            difficulty: "MEDIUM",
            solution: "E+A+R+T+H = 5+1+18+20+8 = 52.",
            options: ["48", "50", "52", "55"],
            answer: 2,
          },
          {
            title: "In a code, LEARN is written as NCGTR. How is STUDY written?",
            difficulty: "HARD",
            solution: "Pattern +2,+4,+6,+8,+10: S+2=U, T+4=X, U+6=A, D+8=L, Y+10=I → UXALI.",
            options: ["UXALI", "UWALI", "VXALJ", "UXAKI"],
            answer: 0,
          },
          {
            title: "If BLUE is called GREEN, GREEN is called RED, and RED is called WHITE, what is the colour of grass?",
            difficulty: "MEDIUM",
            solution: "Grass is green, and GREEN is called RED.",
            options: ["Green", "Red", "White", "Blue"],
            answer: 1,
          },
        ],
      },
    ],
  },
];

const SHEETS = [
  {
    title: "TCS NQT Practice Test 1",
    description: "Mixed aptitude + reasoning set in TCS NQT style.",
    companyName: "TCS",
    difficulty: "MEDIUM",
    estimatedTime: "30:00",
    // question titles (must exist after the topic seed above)
    questions: [
      "If 40% of a number is 120, what is the number?",
      "A train 180 m long crosses a pole in 9 seconds. What is its speed in km/h?",
      "A is B's brother. B is C's mother. How is A related to C?",
      "If CAT is coded as DBU, how is DOG coded?",
      "Two trains start 300 km apart towards each other at 60 km/h and 40 km/h. After how long do they meet?",
    ],
  },
  {
    title: "Infosys Practice Test 1",
    description: "Mixed aptitude + reasoning set in Infosys style.",
    companyName: "Infosys",
    difficulty: "MEDIUM",
    estimatedTime: "30:00",
    questions: [
      "If x is 25% more than y, then y is what percent less than x?",
      "A boat goes 24 km downstream in 2 hours and returns in 3 hours. Find the speed of the stream.",
      "Pointing to a photo, Ravi says: 'She is the daughter of my grandfather's only son.' Who is she?",
      "If WATER = 67 and FIRE = 38 (A=1…Z=26 sums), what is EARTH?",
      "A family has 2 fathers, 2 sons and 1 grandson. What is the minimum number of people?",
    ],
  },
];

const questionIdByTitle = new Map();

for (const tDef of DEMO) {
  let topic = await prisma.topic.findFirst({ where: { title: tDef.title } });
  if (!topic) {
    topic = await prisma.topic.create({
      data: { title: tDef.title, description: tDef.description },
    });
    console.log(`topic created: ${topic.title}`);
  } else {
    console.log(`topic ok: ${topic.title}`);
  }

  for (const sDef of tDef.subtopics) {
    let sub = await prisma.subtopic.findFirst({
      where: { title: sDef.title, topicId: topic.id },
    });
    if (!sub) {
      sub = await prisma.subtopic.create({
        data: { title: sDef.title, description: sDef.description, topicId: topic.id },
      });
      console.log(`  subtopic created: ${sub.title}`);
    } else {
      console.log(`  subtopic ok: ${sub.title}`);
    }

    for (const qDef of sDef.questions) {
      const existing = await prisma.question.findFirst({
        where: { title: qDef.title, subtopicId: sub.id },
      });
      if (existing) {
        questionIdByTitle.set(qDef.title, existing.id);
        continue;
      }
      const created = await prisma.question.create({
        data: {
          title: qDef.title,
          solution: qDef.solution,
          difficulty: qDef.difficulty,
          type: "MCQ",
          subtopicId: sub.id,
          options: {
            create: qDef.options.map((text, i) => ({
              text,
              isCorrect: i === qDef.answer,
            })),
          },
        },
      });
      questionIdByTitle.set(qDef.title, created.id);
      console.log(`    question created: ${qDef.title.slice(0, 50)}…`);
    }
  }
}

for (const sDef of SHEETS) {
  const ids = [];
  for (const title of sDef.questions) {
    let id = questionIdByTitle.get(title);
    if (!id) {
      const found = await prisma.question.findFirst({ where: { title } });
      if (found) id = found.id;
    }
    if (!id) {
      console.error(`sheet question missing: ${title}`);
      continue;
    }
    ids.push(id);
  }
  let sheet = await prisma.sheet.findFirst({ where: { title: sDef.title } });
  if (!sheet) {
    sheet = await prisma.sheet.create({
      data: {
        title: sDef.title,
        description: sDef.description,
        companyName: sDef.companyName,
        difficulty: sDef.difficulty,
        estimatedTime: sDef.estimatedTime,
        sheetQuestions: { create: ids.map((questionId) => ({ questionId })) },
      },
    });
    console.log(`sheet created: ${sheet.title} (${ids.length} questions)`);
  } else {
    // Ensure the sheet maps exactly these 5 questions.
    await prisma.sheetQuestion.deleteMany({ where: { sheetId: sheet.id } });
    await prisma.sheetQuestion.createMany({
      data: ids.map((questionId) => ({ sheetId: sheet.id, questionId })),
    });
    console.log(`sheet ok: ${sheet.title} (${ids.length} questions)`);
  }
}

// Cleanup: remove leftover test fixtures that pollute Topics/Sheets pages.
const testTopics = await prisma.topic.findMany({
  where: {
    OR: [
      { title: { startsWith: "authtest-" } },
      { title: { startsWith: "contenttest-" } },
      { title: { startsWith: "profiletest-" } },
    ],
  },
  select: { id: true, title: true },
});
for (const t of testTopics) {
  await prisma.topic.delete({ where: { id: t.id } });
  console.log(`removed test fixture: ${t.title}`);
}
const testSheets = await prisma.sheet.findMany({
  where: {
    OR: [
      { title: { startsWith: "authtest-" } },
      { title: { startsWith: "contenttest-" } },
      { title: { startsWith: "profiletest-" } },
    ],
  },
  select: { id: true, title: true },
});
for (const s of testSheets) {
  await prisma.sheet.delete({ where: { id: s.id } });
  console.log(`removed test sheet: ${s.title}`);
}

const [topics, subtopics, questions, sheets] = await Promise.all([
  prisma.topic.count(),
  prisma.subtopic.count(),
  prisma.question.count(),
  prisma.sheet.count(),
]);
console.log({ topics, subtopics, questions, sheets });

await prisma.$disconnect();
