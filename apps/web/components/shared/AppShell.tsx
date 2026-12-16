import type { ReactNode } from "react";
import AddToHomeScreenHint from "@/components/shared/pwa/AddToHomeScreenHint";
import TabBar from "@/components/shared/TabBar";

/**
 * The frame of every signed-in screen: a skip link, the page and the bottom tab bar. On an iPhone,
 * it also opens the Add to Home Screen steps once.
 */
export default function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none"
      >
        {children}
      </main>
      <TabBar />
      <AddToHomeScreenHint />
    </>
  );
}
