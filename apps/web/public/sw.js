/**
 * The Stock & Sales service worker. Hand-written, no build step. Registered in production builds
 * only, by components/shared/pwa/ServiceWorkerRegistration.tsx, as /sw.js?v=<build id>.
 *
 * - Static files (Next.js chunks and fonts under /_next/static, icons, the scanner's .wasm): cache
 *   first. Their URLs change when their content does, or the build's cache is new.
 * - Page loads: network first. Offline, the page is offline.html, which reloads by itself when the
 *   connection is back. Pages aren't cached: every screen needs live data, which can't be offline.
 * - /api/*: never touched. Stock, sales and money must always come from the server.
 *
 * Every build has its own cache, named after the ?v= build id. A new build's worker waits until
 * the page sends SKIP_WAITING (after "New version available, Reload", or at once when the page is
 * already that build), then deletes the older caches.
 */

const VERSION = new URL(self.location.href).searchParams.get("v") || "development";

/** Also used by utils/pwa/startServiceWorker.ts to clear caches in development. */
const CACHE_PREFIX = "stock-sales-";
const CACHE_NAME = CACHE_PREFIX + VERSION;

const OFFLINE_URL = "/offline.html";

/** Static files outside the folders below. Next.js serves app/icon.svg and app/apple-icon.png. */
const STATIC_FILES = new Set([
  OFFLINE_URL,
  "/manifest.webmanifest",
  "/icon.svg",
  "/apple-icon.png",
]);
const STATIC_FOLDERS = ["/_next/static/", "/icons/", "/zxing/"];

const isStaticFile = (pathname) =>
  STATIC_FILES.has(pathname) || STATIC_FOLDERS.some((folder) => pathname.startsWith(folder));

self.addEventListener("install", (event) => {
  // cache: "reload" skips the browser's HTTP cache, so the offline page is this build's.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" }))),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      // Start page requests while the worker starts up, instead of after.
      await self.registration.navigationPreload?.enable();
      // Take over open pages now, so their static files are cached from here on.
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(loadPage(event));
  } else if (isStaticFile(url.pathname)) {
    event.respondWith(loadStaticFile(event));
  }
  // Anything else (Next.js page data, /version.json) goes to the network as usual.
});

/** Network first. Only when the network fails: the offline page. */
async function loadPage(event) {
  try {
    return (await event.preloadResponse) ?? (await fetch(event.request));
  } catch {
    const offlinePage = await caches.match(OFFLINE_URL, { cacheName: CACHE_NAME });
    return offlinePage ?? Response.error();
  }
}

/** Cache first. A file fetched from the network is kept for next time. */
async function loadStaticFile(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request);
  if (cached) return cached;

  const response = await fetch(event.request);
  // Whole, same-origin answers only: never an error page or part of a file (206).
  if (response.status === 200 && response.type === "basic") {
    event.waitUntil(cache.put(event.request, response.clone()).catch(() => undefined));
  }
  return response;
}
