"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import SheetHost from "@/components/shared/sheets/SheetHost";
import SheetProvider from "@/components/shared/sheets/SheetProvider";
import { Toaster } from "@/components/ui/sonner";
import { getQueryClient } from "@/lib/queryClient";

/**
 * TanStack Query Devtools, in development and only when asked for in apps/web/.env, because its
 * floating button covers part of the screen (the scanner's close button, for one).
 */
const SHOW_QUERY_DEVTOOLS =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_QUERY_DEVTOOLS === "true";

/** App-wide providers: data cache, bottom sheets and toasts. */
export default function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <SheetProvider>
        {children}
        <SheetHost />
      </SheetProvider>
      <Toaster />
      {SHOW_QUERY_DEVTOOLS ? <ReactQueryDevtools buttonPosition="bottom-right" /> : null}
    </QueryClientProvider>
  );
}
