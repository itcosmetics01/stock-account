import { BUILD_ID } from "@/lib/buildId";

/**
 * Registers the service worker (public/sw.js) and handles new versions.
 *
 * Each build registers /sw.js?v=<build id>. A new id is a new script URL, so the browser installs a
 * new worker for every build. While pages of the previous build are open, the new worker waits:
 *
 * - If this page is the new build already (it was loaded after the deploy), the worker takes over
 *   at once: there is nothing to reload.
 * - If this page is older, `onUpdateReady` shows "New version available". Its `reload` lets the
 *   waiting worker take over, then reloads the page.
 *
 * A page left open across a deploy asks /version.json which build the server runs when it comes
 * back to the foreground, and installs that build's worker itself. If another tab got there first
 * and the new worker is already in charge, the page offers the reload all the same.
 */

/** public/sw.js names its caches with this prefix. */
const CACHE_PREFIX = "stock-sales-";

/** At most one /version.json check per minute, however often the app is switched to. */
const CHECK_GAP_MS = 60_000;

/** Also check every half hour on a screen left open in the foreground. */
const CHECK_INTERVAL_MS = 30 * 60_000;

/** If the new worker hasn't taken over by then, reload anyway: the reloaded page finishes the job. */
const RELOAD_FALLBACK_MS = 3_000;

interface IServiceWorkerOptions {
  /** This page is older than the app the server now runs. Call `reload` when the user agrees. */
  onUpdateReady: (reload: () => void) => void;
}

const scriptUrlOf = (buildId: string) => `/sw.js?v=${encodeURIComponent(buildId)}`;

/** The build a worker belongs to: the `v` in its script URL. */
export const buildIdOfWorker = (scriptUrl: string | undefined): string | null =>
  scriptUrl ? new URL(scriptUrl).searchParams.get("v") : null;

const register = (buildId: string) =>
  navigator.serviceWorker.register(scriptUrlOf(buildId), { scope: "/", updateViaCache: "none" });

/** Starts the service worker for this page. Returns a function that stops watching. */
export function startServiceWorker({ onUpdateReady }: IServiceWorkerOptions): () => void {
  const stop = new AbortController();

  register(BUILD_ID)
    .then((registration) => {
      if (!stop.signal.aborted) watchForNewVersions(registration, onUpdateReady, stop.signal);
    })
    .catch((error: unknown) => {
      // The app works without it, just not offline.
      console.warn("The service worker could not be registered.", error);
    });

  return () => stop.abort();
}

function watchForNewVersions(
  registration: ServiceWorkerRegistration,
  onUpdateReady: IServiceWorkerOptions["onUpdateReady"],
  signal: AbortSignal,
) {
  let isReloadRequested = false;
  let lastCheckAt = 0;

  /** Lets a waiting newer worker take over (the page then reloads, below), or just reloads. */
  const reload = () => {
    isReloadRequested = true;
    const waiting = registration.waiting;
    if (!waiting) {
      window.location.reload();
      return;
    }
    waiting.postMessage({ type: "SKIP_WAITING" });
    window.setTimeout(() => window.location.reload(), RELOAD_FALLBACK_MS);
  };
  const offerReload = () => onUpdateReady(reload);

  // A new worker took over: after "Reload" here, or because a tab of a newer build sent it in.
  navigator.serviceWorker.addEventListener(
    "controllerchange",
    () => {
      if (isReloadRequested) {
        window.location.reload();
        return;
      }
      const controller = navigator.serviceWorker.controller;
      if (controller && buildIdOfWorker(controller.scriptURL) !== BUILD_ID) offerReload();
    },
    { signal },
  );

  /** A new worker has installed, so it waits while pages are open. */
  const handleInstalled = (worker: ServiceWorker) => {
    // The first worker on this device takes over by itself: nothing to update.
    if (!navigator.serviceWorker.controller) return;
    if (buildIdOfWorker(worker.scriptURL) === BUILD_ID) {
      worker.postMessage({ type: "SKIP_WAITING" });
    } else {
      offerReload();
    }
  };

  const watched = new WeakSet<ServiceWorker>();
  const watchWorker = (worker: ServiceWorker | null) => {
    if (!worker || watched.has(worker)) return;
    watched.add(worker);
    if (worker.state === "installed") {
      handleInstalled(worker);
      return;
    }
    worker.addEventListener(
      "statechange",
      () => {
        if (worker.state === "installed") handleInstalled(worker);
      },
      { signal },
    );
  };
  watchWorker(registration.waiting);
  watchWorker(registration.installing);
  registration.addEventListener("updatefound", () => watchWorker(registration.installing), {
    signal,
  });

  /** Installs the worker of the build the server runs now, if this page is a different build. */
  const checkForNewBuild = async () => {
    if (document.visibilityState !== "visible" || Date.now() - lastCheckAt < CHECK_GAP_MS) return;
    lastCheckAt = Date.now();
    try {
      const response = await fetch("/version.json", { cache: "no-store" });
      if (!response.ok) return;
      const { buildId } = (await response.json()) as { buildId?: unknown };
      if (typeof buildId !== "string" || buildId === BUILD_ID || signal.aborted) return;
      await register(buildId);
      // Already in charge (another tab installed it): this page is older all the same.
      if (!registration.waiting && buildIdOfWorker(registration.active?.scriptURL) === buildId) {
        offerReload();
      }
    } catch {
      // Offline, or the server is restarting for the deploy: the next check will see it.
    }
  };
  document.addEventListener("visibilitychange", () => void checkForNewBuild(), { signal });
  const interval = window.setInterval(() => void checkForNewBuild(), CHECK_INTERVAL_MS);
  signal.addEventListener("abort", () => window.clearInterval(interval));
}

/**
 * Development: removes a service worker and caches that a production build left on this origin,
 * so `next dev` is never answered from them.
 */
export async function removeServiceWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(registrations.map((registration) => registration.unregister()));
  if (!("caches" in window)) return;
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)),
  );
}
