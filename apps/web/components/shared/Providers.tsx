"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import SheetHost from "@/components/shared/sheets/SheetHost";
import SheetProvider from "@/components/shared/sheets/SheetProvider";
import { Toaster } from "@/components/ui/sonner";
import { getQueryClient } from "@/lib/queryClient";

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
      {/* Left out of production builds by the package itself. */}
      <ReactQueryDevtools buttonPosition="top-right" />
    </QueryClientProvider>
  );
}
