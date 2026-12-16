"use client";

import type { IPeriodPreset } from "@stock-sales/shared";
import { useId, useState } from "react";
import ListSkeleton from "@/components/shared/ListSkeleton";
import QueryError from "@/components/shared/QueryError";
import { useMe } from "@/service/session/getMe";
import { useSummary } from "../_actions/getSummary";
import InstallCard from "./InstallCard";
import MissingCostNote from "./MissingCostNote";
import PeriodPicker from "./PeriodPicker";
import QuickActions from "./QuickActions";
import ScanButton from "./ScanButton";
import SummaryCards from "./SummaryCards";

/** Scan, quick actions, "Install the app" where the browser offers it, and the period's figures. */
export default function HomeScreen() {
  const [preset, setPreset] = useState<IPeriodPreset>("this_month");
  const periodLabelId = useId();
  const businessName = useMe().data?.business.name;
  const summaryQuery = useSummary({ preset });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold tracking-tight">{businessName ?? "Home"}</h1>
      <ScanButton />
      <QuickActions />
      <InstallCard />

      <section aria-labelledby={periodLabelId} className="flex flex-col gap-3">
        <h2 id={periodLabelId} className="text-xl font-semibold">
          Summary
        </h2>
        <PeriodPicker value={preset} onChange={setPreset} labelId={periodLabelId} />
        {summaryQuery.data ? (
          <div
            className="flex flex-col gap-3 transition-opacity aria-busy:opacity-60"
            aria-busy={summaryQuery.isPlaceholderData}
          >
            <MissingCostNote summary={summaryQuery.data} />
            <SummaryCards summary={summaryQuery.data} />
          </div>
        ) : summaryQuery.isError ? (
          <QueryError error={summaryQuery.error} onRetry={() => void summaryQuery.refetch()} />
        ) : (
          <ListSkeleton rows={3} label="Loading the summary" />
        )}
      </section>
    </div>
  );
}
