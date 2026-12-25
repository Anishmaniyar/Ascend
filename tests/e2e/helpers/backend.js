// E2E backend helper.
// Creates and removes real database fixtures and browser sessions for the
// running API/web stack. Never uses a production database by default.
//
// Override the database with E2E_DATABASE_URL when needed.
// Default: local Docker Postgres on 127.0.0.1:5433, database "ascend".

const ROOT = new URL("../../../", import.meta.url);
const apiModuleUrl = (rel) => new URL(`apps/api/src/${rel}`, ROOT).href;

const DB_URL =
  process.env.E2E_DATABASE_URL ||
  "postgresql://ascend:ascend@127.0.0.1:5433/ascend?schema=public";

process.env.NODE_ENV = process.env.NODE_ENV || "test";
process.env.DB_DRIVER = "pg";
process.env.DATABASE_URL = DB_URL;
process.env.DIRECT_URL = DB_URL;
process.env.QUEUES_ENABLED = "false";
process.env.REDIS_HOST = process.env.REDIS_HOST || "127.0.0.1";
process.env.REDIS_PORT = process.env.REDIS_PORT || "6379";
process.env.JWT_ACCESS_SECRET =
  process.env.E2E_JWT_ACCESS_SECRET || "e2e-access-secret-local-only";
process.env.JWT_REFRESH_SECRET =
  process.env.E2E_JWT_REFRESH_SECRET || "e2e-refresh-secret-local-only";

let cached = null;

export async function getBackend() {
  if (cached) return cached;

  const prisma = (await import(apiModuleUrl("db.js"))).default;
  const authRepository = await import(apiModuleUrl("modules/auth/auth.repository.js"));
  const tokenService = await import(apiModuleUrl("modules/auth/token.service.js"));
  const adminService = await import(apiModuleUrl("modules/admin/admin.service.js"));
  const { disconnectRedis } = await import(apiModuleUrl("cache/redis.client.js"));

  cached = { prisma, authRepository, tokenService, adminService, disconnectRedis };
  return cached;
}

export const e2eTag = (prefix) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// Creates a user with a role and a real AuthSession. Returns the raw refresh
// cookie value so the browser can sign in through POST /auth/refresh.
export async function createUserFixture({ roleName = "USER", tag }) {
  const { prisma, authRepository, tokenService } = await getBackend();

  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) throw new Error(`Role ${roleName} is not seeded`);

  const user = await prisma.user.create({
    data: {
      name: `E2E ${roleName} User`,
      email: `${tag}@example.com`,
      roleId: role.id,
    },
  });

  const refresh = tokenService.generateRefreshToken();
  await authRepository.createAuthSession({
    userId: user.id,
    refreshTokenHash: refresh.tokenHash,
    expiresAt: refresh.expiresAt,
  });

  return { user, refreshToken: refresh.token };
}

export async function addAuthCookie(context, refreshToken) {
  const webUrl = new URL(process.env.E2E_WEB_URL || "http://localhost:3001");
  await context.addCookies([
    {
      name: "refresh_token",
      value: refreshToken,
      domain: webUrl.hostname,
      path: "/",
      httpOnly: true,
      secure: webUrl.protocol === "https:",
      sameSite: "Lax",
    },
  ]);
}

export async function createContentFixture({ tag }) {
  const { adminService } = await getBackend();

  const topic = await adminService.createTopicService(
    `E2E Topic ${tag} preparation`,
    "Topic created by the E2E test suite.",
  );
  const subtopic = await adminService.createSubTopicService(
    `E2E Subtopic ${tag}`,
    "Subtopic created by the E2E test suite.",
    topic.id,
  );
  const question = await adminService.createQuestionService(
    `E2E Question ${tag} what is the correct answer`,
    "EASY",
    "MCQ",
    "The first option is correct.",
    subtopic.id,
    [
      { text: `Correct option ${tag}`, isCorrect: true },
      { text: `Wrong option ${tag}`, isCorrect: false },
    ],
  );

  return { topic, subtopic, question };
}

export async function cleanupFixtures({ userIds = [], topicIds = [], discussionTitlePrefix } = {}) {
  const { prisma, disconnectRedis } = await getBackend();

  if (discussionTitlePrefix) {
    await prisma.discussion
      .deleteMany({ where: { title: { startsWith: discussionTitlePrefix } } })
      .catch(() => {});
  }
  if (userIds.length > 0) {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } }).catch(() => {});
  }
  if (topicIds.length > 0) {
    await prisma.topic.deleteMany({ where: { id: { in: topicIds } } }).catch(() => {});
  }
  await disconnectRedis().catch(() => {});
}
