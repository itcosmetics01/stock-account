"use client";

import type { ISummaryView } from "@stock-sales/shared";
import { CircleAlertIcon } from "lucide-react";
import Link from "next/link";
import Money from "@/components/shared/Money";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { pluralize } from "@/lib/utils";

/** Profit leaves out sales whose product has no cost yet: say so, and how to fix it. */
export default function MissingCostNote({ summary }: { summary: ISummaryView }) {
  const { fromTaka } = useMoneyFormat();
  if (summary.salesMissingCost === 0) return null;

  return (
    <Alert className="gap-1 border-warning/40 bg-warning/10 p-4 text-foreground">
      <CircleAlertIcon aria-hidden className="text-warning" />
      <AlertTitle className="text-base">
        Profit leaves out {pluralize(summary.salesMissingCost, "sale")} worth{" "}
        <Money money={fromTaka(summary.revenueMissingCostBdtPoisha)} />
      </AlertTitle>
      <AlertDescription className="text-base text-foreground/80">
        Their products have no cost yet. Add the price per item to those purchases in{" "}
        <Link href="/purchases">Purchases</Link>.
      </AlertDescription>
    </Alert>
  );
}
