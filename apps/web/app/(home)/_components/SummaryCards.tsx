"use client";

import { formatRate, type ISummaryView } from "@stock-sales/shared";
import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import type { IMoneyText } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { formatMoneyText } from "@/utils/moneyText";

interface ISummaryCardProps {
  label: string;
  /** A count, or an amount in both currencies. */
  value: string | IMoneyText;
  detail?: ReactNode;
  href?: Route;
  className?: string;
}

function SummaryCard({ label, value, detail, href, className }: ISummaryCardProps) {
  const { main, other } = typeof value === "string" ? { main: value, other: null } : value;
  const content = (
    <>
      <p className="text-base text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl leading-none font-bold tracking-tight tabular-nums">{main}</p>
      {other ? (
        <p className="mt-1 text-lg leading-tight font-semibold text-muted-foreground tabular-nums">
          {other}
        </p>
      ) : null}
      {detail ? <p className="mt-2 text-sm text-muted-foreground">{detail}</p> : null}
    </>
  );
  const cardClassName = cn("block rounded-2xl bg-card p-4", className);
  return href ? (
    <Link
      href={href}
      className={cn(
        cardClassName,
        "outline-none hover:bg-card/80 focus-visible:ring-3 focus-visible:ring-ring/50",
      )}
    >
      {content}
    </Link>
  ) : (
    <div className={cardClassName}>{content}</div>
  );
}

/** The period's figures in taka and euros (which comes first is chosen under More). Net profit is the largest. */
export default function SummaryCards({ summary }: { summary: ISummaryView }) {
  const { eurToBdt, fromTaka } = useMoneyFormat();
  const isLoss = summary.netProfitBdtPoisha < 0;
  const netProfit = fromTaka(summary.netProfitBdtPoisha);
  const { cashSpent } = summary;

  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2 rounded-2xl bg-card p-5">
        <p className="text-lg font-medium">Net profit</p>
        <p
          className={cn(
            "mt-1 text-6xl leading-none font-bold tracking-tight tabular-nums",
            isLoss && "text-destructive",
          )}
        >
          {netProfit.main}
        </p>
        {netProfit.other ? (
          <p
            className={cn(
              "mt-2 text-2xl leading-none font-semibold tabular-nums",
              isLoss ? "text-destructive/80" : "text-muted-foreground",
            )}
          >
            {netProfit.other}
          </p>
        ) : null}
        <p className="mt-3 text-sm text-muted-foreground">
          {formatMoneyText(fromTaka(summary.grossProfitBdtPoisha))} from sales −{" "}
          {formatMoneyText(fromTaka(summary.expensesBdtPoisha))} expenses
        </p>
        {eurToBdt ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Euros at {formatRate(eurToBdt)} per €1, the rate in Settings
          </p>
        ) : null}
      </div>
      <SummaryCard
        label="Sales"
        value={fromTaka(summary.revenueBdtPoisha)}
        detail={`${pluralize(summary.salesCount, "sale")} · ${pluralize(summary.itemsSold, "item")}`}
        href="/sales"
      />
      <SummaryCard
        label="Customers owe you"
        value={fromTaka(summary.unpaidBdtPoisha)}
        detail={
          summary.unpaidCount > 0
            ? `${pluralize(summary.unpaidCount, "unpaid sale")}`
            : "Everyone has paid"
        }
        href="/sales?filter=unpaid"
      />
      <SummaryCard
        label="Items in stock"
        value={summary.itemsInStock.toLocaleString("en-IN")}
        detail={
          summary.toDeliverCount > 0
            ? `${pluralize(summary.toDeliverCount, "sale")} to deliver`
            : undefined
        }
        href="/stock"
      />
      <SummaryCard
        label="Stock value"
        value={fromTaka(summary.stockValueBdtPoisha)}
        detail={
          summary.productsMissingCost > 0
            ? `${pluralize(summary.productsMissingCost, "product")} without a cost not counted`
            : "At cost"
        }
      />
      <SummaryCard
        label="Cash spent"
        value={fromTaka(cashSpent.totalBdtPoisha)}
        detail={`Goods ${formatMoneyText(fromTaka(cashSpent.goodsBdtPoisha))} · shipping and customs ${formatMoneyText(
          fromTaka(cashSpent.shippingBdtPoisha + cashSpent.customsBdtPoisha),
        )} · expenses ${formatMoneyText(fromTaka(cashSpent.expensesBdtPoisha))}`}
        className="col-span-2"
      />
    </div>
  );
}
