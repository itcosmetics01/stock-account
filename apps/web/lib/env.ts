/**
 * The web app's environment, validated with Zod when Next.js loads its config (`next dev`,
 * `next build`, `next start`). Server-side only: nothing here reaches the browser, except the
 * build id, which next.config.ts hands on as NEXT_PUBLIC_BUILD_ID.
 *
 * Imported by next.config.ts, which Node loads natively, so keep this file to plain TypeScript.
 */
import { z } from "zod";

const DEV_API_URL = "http://localhost:4000";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  /**
   * Where `/api/*` is proxied to. Read when the app is built: the rewrite is compiled into the
   * build, so rebuild after changing it. Defaults to the local API outside production.
   */
  API_URL: z.url({ error: "API_URL must be a URL, like http://localhost:4000" }).optional(),
  /**
   * "true" shows TanStack Query Devtools in development. Read in the browser
   * (components/shared/Providers.tsx), where Next.js inlines NEXT_PUBLIC_ variables. Only checked here.
   */
  NEXT_PUBLIC_QUERY_DEVTOOLS: z
    .enum(["true", "false"], { error: 'NEXT_PUBLIC_QUERY_DEVTOOLS must be "true" or "false"' })
    .optional(),
  /**
   * Names the build, like a commit SHA. The service worker is registered as /sw.js?v=<BUILD_ID>
   * and names its caches after it. Optional: by default every build gets a new id. Set it per
   * build (on the build command), not in .env: the same id twice hides the new version.
   */
  BUILD_ID: z
    .string()
    .regex(/^[\w.-]{1,64}$/, {
      error:
        "BUILD_ID must be 1 to 64 letters, digits, dots, dashes or underscores, like a commit SHA",
    })
    .optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

const { NODE_ENV, API_URL, BUILD_ID } = parsed.data;

/**
 * `next build` compiles the rewrite to API_URL into the build, so a production build must name it.
 * `next typegen` also loads the config in production mode but never proxies, so it doesn't.
 */
const isTypegen = process.argv.includes("typegen");

if (NODE_ENV === "production" && !API_URL && !isTypegen) {
  throw new Error(
    "Invalid environment variables:\n✖ API_URL is required in production: the API's URL, like https://api.example.com",
  );
}

export const env = {
  NODE_ENV,
  /** No trailing slash, so `${env.API_URL}/api/...` is always well formed. */
  API_URL: (API_URL ?? DEV_API_URL).replace(/\/+$/, ""),
  /** Set only when the build was given one. next.config.ts makes one otherwise. */
  BUILD_ID,
};
