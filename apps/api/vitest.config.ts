import "dotenv/config";
import { defineConfig } from "vitest/config";

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl) {
  throw new Error(
    "TEST_DATABASE_URL is not set. API tests need their own database (they empty it): see apps/api/.env.example.",
  );
}
if (testDatabaseUrl === process.env.DATABASE_URL) {
  throw new Error(
    "TEST_DATABASE_URL must not be your DATABASE_URL: the tests empty their database.",
  );
}

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["./test/globalSetup.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl,
      JWT_SECRET: "test-only-secret-that-is-at-least-32-bytes",
      LOG_LEVEL: "silent",
      COOKIE_SECURE: "false",
    },
    // The local Prisma Postgres server has a single shared session: run test files one by one.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
