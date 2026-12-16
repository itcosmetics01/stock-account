import type { Metadata } from "next";
import { Suspense } from "react";
import ListSkeleton from "@/components/shared/ListSkeleton";
import SalesScreen from "../_components/SalesScreen";

export const metadata: Metadata = { title: "Sales" };

export default function SalesPage() {
  return (
    // The screen keeps its filter and search in the URL (?filter=&q=), so Back restores them.
    <Suspense fallback={<ListSkeleton />}>
      <SalesScreen />
    </Suspense>
  );
}
