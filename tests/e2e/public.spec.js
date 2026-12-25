import { test, expect } from "@playwright/test";

test.describe("public pages", () => {
  test("landing page loads", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Practice with purpose/i }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Start Practicing/i }).first()).toBeVisible();
  });

  test("login page shows Google sign-in", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("button", { name: /Continue with Google/i }),
    ).toBeVisible();
  });

  test("signup page shows Google sign-up", async ({ page }) => {
    await page.goto("/register");
    await expect(
      page.getByRole("button", { name: /Continue with Google/i }),
    ).toBeVisible();
  });
});
