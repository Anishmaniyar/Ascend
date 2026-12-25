import { test, expect } from "@playwright/test";
import {
  addAuthCookie,
  cleanupFixtures,
  createUserFixture,
  e2eTag,
  getBackend,
} from "./helpers/backend.js";

const tag = e2eTag("e2e-disc");
let context;
let userIds = [];
let discussionTitle;

test.beforeAll(async ({ browser }) => {
  const { user, refreshToken } = await createUserFixture({ tag: `${tag}-user` });
  userIds = [user.id];
  context = await browser.newContext({
    baseURL: process.env.E2E_WEB_URL || "http://localhost:3001",
  });
  await addAuthCookie(context, refreshToken);
  discussionTitle = `E2E discussion ${tag} how to prepare`;
});

test.afterAll(async () => {
  if (context) await context.close();
  await cleanupFixtures({ userIds, discussionTitlePrefix: discussionTitle });
  const { prisma } = await getBackend();
  await prisma.$disconnect().catch(() => {});
});

test("create a discussion and see it in the list", async () => {
  const page = await context.newPage();
  await page.goto("/discussions");
  await expect(page.getByRole("heading", { name: "Discussions" })).toBeVisible();

  await page.getByRole("button", { name: "New Discussion" }).click();
  await page.locator("#discussion-title").fill(discussionTitle);
  await page.locator("#discussion-content").fill("This discussion was created by the E2E test suite.");
  await page.locator("#discussion-tag").fill("E2E");
  await page.getByRole("button", { name: "Post Discussion" }).click();

  await expect(page.getByText(discussionTitle)).toBeVisible();
  await page.close();
});
