import { formatBdt, type ISummaryView } from "@stock-sales/shared";
import Link from "next/link";
import type { Route } from "next";
import type { ReactNode } from "react";
import { cn, pluralize } from "@/lib/utils";

interface ISummaryCardProps {
  label: string;
  value: string;
  detail?: ReactNode;
  href?: Route;
  className?: string;
}

function SummaryCard({ label, value, detail, href, className }: ISummaryCardProps) {
  const content = (
    <>
      <p className="text-base text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl leading-none font-bold tracking-tight tabular-nums">{value}</p>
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

/** The period's figures. Net profit is the largest. */
export default function SummaryCards({ summary }: { summary: ISummaryView }) {
  const isLoss = summary.netProfitBdtPoisha < 0;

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
          {summary.display.netProfit}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          {summary.display.grossProfit} from sales − {summary.display.expenses} expenses
        </p>
      </div>
      <SummaryCard
        label="Sales"
        value={summary.display.revenue}
        detail={`${pluralize(summary.salesCount, "sale")} · ${pluralize(summary.itemsSold, "item")}`}
        href="/sales"
      />
      <SummaryCard
        label="Customers owe you"
        value={summary.display.unpaid}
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
        value={summary.display.stockValue}
        detail={
          summary.productsMissingCost > 0
            ? `${pluralize(summary.productsMissingCost, "product")} without a cost not counted`
            : "At cost"
        }
      />
      <SummaryCard
        label="Cash spent"
        value={summary.display.cashSpent}
        detail={`Goods ${formatBdt(summary.cashSpent.goodsBdtPoisha)} · shipping and customs ${formatBdt(
          summary.cashSpent.shippingBdtPoisha + summary.cashSpent.customsBdtPoisha,
        )} · expenses ${formatBdt(summary.cashSpent.expensesBdtPoisha)}`}
        className="col-span-2"
      />
    </div>
  );
}
