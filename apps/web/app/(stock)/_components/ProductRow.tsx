"use client";

import type { IProductView } from "@stock-sales/shared";
import Link from "next/link";
import StockStatusBadge from "@/components/shared/badges/StockStatusBadge";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { cn } from "@/lib/utils";

/** One product in the Stock list: cost, price and profit in taka and euros. The stock number is the big one. */
export default function ProductRow({ product }: { product: IProductView }) {
  const { fromTaka } = useMoneyFormat();
  const { stats } = product;
  const isArchived = product.archivedAt !== null;
  const figures = [
    { label: "Cost", money: fromTaka(stats.avgCostBdtPoisha) },
    { label: "Price", money: fromTaka(product.sellPriceBdtPoisha) },
    { label: "Profit", money: fromTaka(stats.marginBdtPoisha) },
  ];

  return (
    <Link
      href={`/stock/${product.id}`}
      className={cn(
        "flex items-center gap-4 rounded-2xl border px-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50",
        isArchived && "opacity-70",
      )}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg leading-snug font-semibold">{product.name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {[product.category, isArchived ? "Archived" : null].filter(Boolean).join(" · ") ||
            "No category"}
        </p>
        <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm leading-snug tabular-nums">
          {figures.map((figure) => (
            <div key={figure.label}>
              <dt className="text-muted-foreground">{figure.label}</dt>
              <dd className="font-medium">{figure.money.main}</dd>
              {figure.money.other ? (
                <dd className="text-muted-foreground">{figure.money.other}</dd>
              ) : null}
            </div>
          ))}
        </dl>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="text-4xl leading-none font-bold tabular-nums">
          {stats.inStock.toLocaleString("en-IN")}
          <span className="sr-only"> in stock</span>
        </span>
        <StockStatusBadge status={stats.stockStatus} />
      </div>
    </Link>
  );
}
