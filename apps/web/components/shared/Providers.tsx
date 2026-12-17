"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import ServiceWorkerRegistration from "@/components/shared/pwa/ServiceWorkerRegistration";
import SheetHost from "@/components/shared/sheets/SheetHost";
import SheetProvider from "@/components/shared/sheets/SheetProvider";
import ThemeSync from "@/components/shared/ThemeSync";
import { Toaster } from "@/components/ui/sonner";
import { getQueryClient } from "@/lib/queryClient";
// Starts listening for the browser's install prompt as the app loads, on every page.
import "@/utils/pwa/installPrompt";

/**
 * TanStack Query Devtools, in development and only when asked for in apps/web/.env, because its
 * floating button covers part of the screen (the scanner's close button, for one).
 */
const SHOW_QUERY_DEVTOOLS =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_QUERY_DEVTOOLS === "true";

/** App-wide providers: data cache, bottom sheets, toasts, the theme and the service worker. */
export default function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <SheetProvider>
        {children}
        <SheetHost />
      </SheetProvider>
      <Toaster />
      <ThemeSync />
      <ServiceWorkerRegistration />
      {SHOW_QUERY_DEVTOOLS ? <ReactQueryDevtools buttonPosition="bottom-right" /> : null}
    </QueryClientProvider>
  );
}
