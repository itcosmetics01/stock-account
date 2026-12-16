import type { Metadata } from "next";
import { Suspense } from "react";
import ListSkeleton from "@/components/shared/ListSkeleton";
import StockScreen from "../_components/StockScreen";

export const metadata: Metadata = { title: "Stock" };

export default function StockPage() {
  return (
    // The screen keeps its search and filter in the URL (?q=&filter=), so Back restores them.
    <Suspense fallback={<ListSkeleton />}>
      <StockScreen />
    </Suspense>
  );
}
