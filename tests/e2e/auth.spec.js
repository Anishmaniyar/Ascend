import { test, expect } from "@playwright/test";
import {
  addAuthCookie,
  cleanupFixtures,
  createUserFixture,
  e2eTag,
  getBackend,
} from "./helpers/backend.js";

const tag = e2eTag("e2e-auth");
let context;
let userIds = [];

test.beforeAll(async ({ browser }) => {
  const { user, refreshToken } = await createUserFixture({ tag });
  userIds = [user.id];
  context = await browser.newContext({
    baseURL: process.env.E2E_WEB_URL || "http://localhost:3001",
  });
  await addAuthCookie(context, refreshToken);
});

test.afterAll(async () => {
  if (context) await context.close();
  await cleanupFixtures({ userIds });
  const { prisma } = await getBackend();
  await prisma.$disconnect().catch(() => {});
});

test.describe("authenticated session", () => {
  test("dashboard loads the signed-in user", async () => {
    const page = await context.newPage();
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: /Your prep, carried forward/i }),
    ).toBeVisible();
    await expect(page.getByAltText("E2E USER User").first()).toBeVisible();
    await page.close();
  });

  test("topics page loads for the signed-in user", async () => {
    const page = await context.newPage();
    await page.goto("/topics");
    await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();
    await expect(page.getByPlaceholder(/Search topics/i)).toBeVisible();
    await page.close();
  });
});
