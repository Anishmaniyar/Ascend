import { test, expect } from "@playwright/test";
import {
  addAuthCookie,
  cleanupFixtures,
  createUserFixture,
  e2eTag,
  getBackend,
} from "./helpers/backend.js";

const tag = e2eTag("e2e-admin");
let context;
let userIds = [];
const topicTitle = `E2E Admin Topic ${tag} created in UI`;
let createdTopicId = null;

test.beforeAll(async ({ browser }) => {
  const { user, refreshToken } = await createUserFixture({
    tag: `${tag}-user`,
    roleName: "ADMIN",
  });
  userIds = [user.id];
  context = await browser.newContext({
    baseURL: process.env.E2E_WEB_URL || "http://localhost:3001",
  });
  await addAuthCookie(context, refreshToken);
});

test.afterAll(async () => {
  if (context) await context.close();
  await cleanupFixtures({ userIds, topicIds: createdTopicId ? [createdTopicId] : [] });
  const { prisma } = await getBackend();
  await prisma.$disconnect().catch(() => {});
});

test("admin creates a topic from the admin console", async () => {
  const page = await context.newPage();
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Admin Console" })).toBeVisible();

  const form = page.locator("form", { hasText: "Create Topic" });
  await expect(form).toBeVisible();
  await form.getByPlaceholder("Title (min 10 chars)").fill(topicTitle);
  await form
    .getByPlaceholder("Description (min 10 chars)")
    .fill("Topic created by the E2E admin test.");
  await form.getByRole("button", { name: "Create" }).click();

  await expect(page.getByText(topicTitle)).toBeVisible();

  const { prisma } = await getBackend();
  const topic = await prisma.topic.findFirst({ where: { title: topicTitle } });
  createdTopicId = topic?.id || null;

  await page.close();
});
