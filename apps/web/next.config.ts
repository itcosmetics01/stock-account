import path from "node:path";
import type { NextConfig } from "next";
import { env } from "./lib/env.ts";

/** Turbopack and output tracing must see the whole monorepo (packages/shared, hoisted node_modules). */
const MONOREPO_ROOT = path.join(import.meta.dirname, "../..");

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
  // `next dev` would otherwise write an AGENTS.md with instructions for AI coding tools.
  agentRules: false,
  experimental: { agentUpgrade: false },

  /**
   * Same origin: the browser only calls /api/*, which Next.js proxies to the API. The session
   * cookie stays first-party, which Safari on iPhone requires.
   */
  rewrites() {
    return Promise.resolve([{ source: "/api/:path*", destination: `${env.API_URL}/api/:path*` }]);
  },

  headers() {
    // The API sets its own headers (helmet), so leave /api/* alone.
    return Promise.resolve([{ source: "/((?!api/).*)", headers: SECURITY_HEADERS }]);
  },
};

export default nextConfig;
