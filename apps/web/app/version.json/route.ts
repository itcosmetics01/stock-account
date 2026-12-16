import { BUILD_ID } from "@/lib/buildId";

/** Answered fresh every time: a cached answer would hide a deploy. */
export const dynamic = "force-dynamic";

/**
 * GET /version.json: the build this server runs. A page left open across a deploy asks when it
 * comes back to the foreground, then offers "New version available" (utils/pwa/startServiceWorker.ts).
 */
export function GET() {
  return Response.json({ buildId: BUILD_ID }, { headers: { "Cache-Control": "no-store" } });
}
