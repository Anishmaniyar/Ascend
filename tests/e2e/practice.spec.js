import { test, expect } from "@playwright/test";
import {
  addAuthCookie,
  cleanupFixtures,
  createContentFixture,
  createUserFixture,
  e2eTag,
  getBackend,
} from "./helpers/backend.js";

const tag = e2eTag("e2e-practice");
let context;
let userIds = [];
let topicIds = [];
let content;

test.beforeAll(async ({ browser }) => {
  const { user, refreshToken } = await createUserFixture({ tag: `${tag}-user` });
  userIds = [user.id];
  content = await createContentFixture({ tag });
  topicIds = [content.topic.id];

  context = await browser.newContext({
    baseURL: process.env.E2E_WEB_URL || "http://localhost:3001",
  });
  await addAuthCookie(context, refreshToken);
});

test.afterAll(async () => {
  if (context) await context.close();
  await cleanupFixtures({ userIds, topicIds });
  const { prisma } = await getBackend();
  await prisma.$disconnect().catch(() => {});
});

test("practice a seeded question from topics to results", async () => {
  const page = await context.newPage();

  await page.goto("/topics");
  await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();

  await page.getByPlaceholder(/Search topics/i).fill(tag);
  await page.getByRole("link", { name: new RegExp(content.topic.title) }).click();
  await expect(page).toHaveURL(new RegExp(`/topics/${content.topic.id}`));

  await page.getByRole("link", { name: new RegExp(content.subtopic.title) }).click();
  await expect(page).toHaveURL(
    new RegExp(`/topics/${content.topic.id}/${content.subtopic.id}`),
  );

  await page.getByRole("button", { name: /Start Practice Session/i }).click();
  await expect(page).toHaveURL(/\/practice\/session\?sessionId=/);

  await expect(page.getByText(content.question.title)).toBeVisible();
  await page.getByRole("button", { name: new RegExp(`Correct option ${tag}`) }).click();
  await expect(page.getByText("Answer recorded")).toBeVisible();

  await page.getByRole("button", { name: "Submit Session" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Submit Practice Session?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Confirm Submit" }).click();

  await expect(page).toHaveURL(/\/practice\/session\/result\?sessionId=/);
  await expect(page.getByRole("heading", { name: "Session Complete!" })).toBeVisible();
  await expect(page.getByText("Correct", { exact: true })).toBeVisible();

  await page.close();
});
