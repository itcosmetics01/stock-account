/**
 * Environment variables, validated once at startup. Import `env` instead of reading process.env.
 * The API refuses to start when something is missing or wrong.
 */
import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  // Unset means production, so a host that doesn't set it (Vercel) still gets secure cookies and
  // no dev CORS. .env sets development for local work, and the tests set test.
  NODE_ENV: z.enum(["development", "test", "production"]).default("production"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is required" })
    .regex(/^postgres(ql)?:\/\//, "DATABASE_URL must be a direct postgres:// connection string"),
  JWT_SECRET: z
    .string({ error: "JWT_SECRET is required" })
    .refine(
      (secret) => Buffer.byteLength(secret, "utf8") >= 32,
      "JWT_SECRET must be at least 32 bytes. Generate one with: openssl rand -base64 48",
    ),
  WEB_ORIGIN: z.url().optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  COOKIE_SECURE: z.stringbool().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
  /** Send the session cookie over HTTPS only. On by default in production. */
  cookieSecure: parsed.data.COOKIE_SECURE ?? parsed.data.NODE_ENV === "production",
};
