import os from "node:os";
import path from "node:path";
import type { NextConfig } from "next";
import { env } from "./lib/env.ts";

/** Turbopack and output tracing must see the whole monorepo (packages/shared, hoisted node_modules). */
const MONOREPO_ROOT = path.join(import.meta.dirname, "../..");

/**
 * This computer's own network addresses, like 192.168.1.62, read when the dev server starts.
 * `next dev` only trusts localhost: a phone on the same Wi-Fi opening http://192.168.1.62:3000
 * would get the page but not its dev connection (/_next/hmr), so React would never start and
 * the sign-in form would do nothing.
 */
const LOCAL_NETWORK_ADDRESSES = Object.values(os.networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);

/**
 * This build's id (lib/buildId.ts). The service worker is registered as /sw.js?v=<id> and names its
 * caches after it, and /version.json reports it, so pages left open learn about a deploy.
 * BUILD_ID sets it; otherwise each build makes one. It goes into process.env because Next.js
 * inlines NEXT_PUBLIC_ variables from there, and because its build workers load this file again:
 * they inherit the variable, so the whole build agrees on one id.
 */
const BUILD_ID = (process.env.NEXT_PUBLIC_BUILD_ID ??= env.BUILD_ID ?? Date.now().toString(36));

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  // The barcode scanner needs the camera. Nothing else is used.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: MONOREPO_ROOT,
  turbopack: { root: MONOREPO_ROOT },
  typedRoutes: true,
  poweredByHeader: false,
  // Next.js's own build id matches ours, so .next/BUILD_ID names the service worker version too.
  generateBuildId: () => BUILD_ID,
  // `next dev` would otherwise write an AGENTS.md with instructions for AI coding tools.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Lets a phone on the same Wi-Fi use `npm run dev` (see LOCAL_NETWORK_ADDRESSES).
  allowedDevOrigins: LOCAL_NETWORK_ADDRESSES,

  /**
   * Same origin: the browser only calls /api/*, which Next.js proxies to the API. The session
   * cookie stays first-party, which Safari on iPhone requires.
   */
  rewrites() {
    return Promise.resolve([{ source: "/api/:path*", destination: `${env.API_URL}/api/:path*` }]);
  },

  headers() {
    return Promise.resolve([
      // The API sets its own headers (helmet), so leave /api/* alone.
      { source: "/((?!api/).*)", headers: SECURITY_HEADERS },
      {
        // The service worker: always fetched fresh, and only allowed to talk to this origin.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ]);
  },
};

export default nextConfig;
