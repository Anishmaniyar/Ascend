# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: practice.spec.js >> practice a seeded question from topics to results
- Location: tests\e2e\practice.spec.js:36:1

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: 'Submit Practice Session?' })
Expected: visible
Timeout: 10000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: 'Submit Practice Session?' }) with timeout 10000ms
  - waiting for getByRole('heading', { name: 'Submit Practice Session?' })

```

```yaml
- banner:
  - text: A Ascend
  - navigation "Primary":
    - link "Topics":
      - /url: /topics
    - link "Sheets":
      - /url: /sheets
    - link "Leaderboards":
      - /url: /leaderboard
    - link "Contests":
      - /url: /contests
  - button "Notifications"
  - button "Switch to dark mode"
  - text: "0"
  - button "Profile menu": EU
- main:
  - link "Back":
    - /url: /topics
  - heading "Session Complete!" [level=1]
  - paragraph: E2E Subtopic e2e-practice-1798176231068-g9erx9 — E2E Topic e2e-practice-1798176231068-g9erx9 preparation
  - paragraph: Your Score
  - paragraph: 1/1
  - paragraph: "1"
  - paragraph: Correct
  - paragraph: "0"
  - paragraph: Incorrect
  - paragraph: "0"
  - paragraph: Unanswered
  - paragraph: 100%
  - paragraph: Accuracy
  - text: "Time taken: 00:01 Completed: 12/25/2026, 10:53:53 AM"
  - button "Practice Again"
  - link "Back":
    - /url: /topics
  - heading "Question Review" [level=2]
  - button "Show Review"
- alert
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | import {
  3  |   addAuthCookie,
  4  |   cleanupFixtures,
  5  |   createContentFixture,
  6  |   createUserFixture,
  7  |   e2eTag,
  8  |   getBackend,
  9  | } from "./helpers/backend.js";
  10 | 
  11 | const tag = e2eTag("e2e-practice");
  12 | let context;
  13 | let userIds = [];
  14 | let topicIds = [];
  15 | let content;
  16 | 
  17 | test.beforeAll(async ({ browser }) => {
  18 |   const { user, refreshToken } = await createUserFixture({ tag: `${tag}-user` });
  19 |   userIds = [user.id];
  20 |   content = await createContentFixture({ tag });
  21 |   topicIds = [content.topic.id];
  22 | 
  23 |   context = await browser.newContext({
  24 |     baseURL: process.env.E2E_WEB_URL || "http://localhost:3001",
  25 |   });
  26 |   await addAuthCookie(context, refreshToken);
  27 | });
  28 | 
  29 | test.afterAll(async () => {
  30 |   if (context) await context.close();
  31 |   await cleanupFixtures({ userIds, topicIds });
  32 |   const { prisma } = await getBackend();
  33 |   await prisma.$disconnect().catch(() => {});
  34 | });
  35 | 
  36 | test("practice a seeded question from topics to results", async () => {
  37 |   const page = await context.newPage();
  38 | 
  39 |   await page.goto("/topics");
  40 |   await expect(page.getByRole("heading", { name: "Topics" })).toBeVisible();
  41 | 
  42 |   await page.getByPlaceholder(/Search topics/i).fill(tag);
  43 |   await page.getByRole("link", { name: new RegExp(content.topic.title) }).click();
  44 |   await expect(page).toHaveURL(new RegExp(`/topics/${content.topic.id}`));
  45 | 
  46 |   await page.getByRole("link", { name: new RegExp(content.subtopic.title) }).click();
  47 |   await expect(page).toHaveURL(
  48 |     new RegExp(`/topics/${content.topic.id}/${content.subtopic.id}`),
  49 |   );
  50 | 
  51 |   await page.getByRole("button", { name: /Start Practice Session/i }).click();
  52 |   await expect(page).toHaveURL(/\/practice\/session\?sessionId=/);
  53 | 
  54 |   await expect(page.getByText(content.question.title)).toBeVisible();
  55 |   await page.getByRole("button", { name: new RegExp(`Correct option ${tag}`) }).click();
  56 |   await expect(page.getByText("Answer recorded")).toBeVisible();
  57 | 
  58 |   await page.getByRole("button", { name: "Submit Session" }).first().click();
  59 |   await expect(
  60 |     page.getByRole("heading", { name: "Submit Practice Session?" }),
> 61 |   ).toBeVisible();
     |     ^ Error: expect(locator).toBeVisible() failed
  62 |   await page.getByRole("button", { name: "Confirm Submit" }).click();
  63 | 
  64 |   await expect(page).toHaveURL(/\/practice\/session\/result\?sessionId=/);
  65 |   await expect(page.getByRole("heading", { name: "Session Complete!" })).toBeVisible();
  66 |   await expect(page.getByText("Correct", { exact: true })).toBeVisible();
  67 | 
  68 |   await page.close();
  69 | });
  70 | 
```