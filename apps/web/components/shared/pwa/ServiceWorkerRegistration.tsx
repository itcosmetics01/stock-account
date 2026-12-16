"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { removeServiceWorkers, startServiceWorker } from "@/utils/pwa/startServiceWorker";

const UPDATE_TOAST_ID = "new-version";

/**
 * Production builds: registers the service worker (public/sw.js), which serves the offline page
 * and caches static files, and offers "New version available, Reload" after a deploy.
 *
 * Development: removes a worker a production build may have left on this origin, so `next dev`
 * is never answered from its caches.
 */
export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      void removeServiceWorkers();
      return;
    }
    return startServiceWorker({
      onUpdateReady: (reload) => {
        toast("New version available", {
          id: UPDATE_TOAST_ID,
          // Stays until used or swiped away: the old version keeps working meanwhile.
          duration: Number.POSITIVE_INFINITY,
          action: { label: "Reload", onClick: reload },
        });
      },
    });
  }, []);

  return null;
}
