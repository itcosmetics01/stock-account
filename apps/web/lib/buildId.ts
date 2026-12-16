/**
 * The id of the build this code belongs to, set by next.config.ts and inlined when the app is
 * built. The service worker's version is the same id (`/sw.js?v=<id>`).
 */
export const BUILD_ID = process.env.NEXT_PUBLIC_BUILD_ID ?? "development";
