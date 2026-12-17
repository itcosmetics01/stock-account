"use client";

import type { IProductView } from "@stock-sales/shared";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { pluralize } from "@/lib/utils";

/** Cost each, sells for, profit each, bought, sold and stock value. Amounts in taka and euros. */
export default function ProductStats({ product }: { product: IProductView }) {
  const { fromTaka } = useMoneyFormat();
  const { stats } = product;
  const count = (value: number) => ({ main: value.toLocaleString("en-IN"), other: null });
  const figures = [
    { label: "Cost each", value: fromTaka(stats.avgCostBdtPoisha) },
    { label: "Sells for", value: fromTaka(product.sellPriceBdtPoisha) },
    { label: "Profit each", value: fromTaka(stats.marginBdtPoisha) },
    { label: "Bought", value: count(stats.purchased) },
    { label: "Sold", value: count(stats.sold) },
    { label: "Stock value", value: fromTaka(stats.stockValueBdtPoisha) },
  ];

  return (
    <section aria-label="Figures">
      <dl className="grid grid-cols-3 gap-x-4 gap-y-4 rounded-2xl border p-4">
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-sm text-muted-foreground">{figure.label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{figure.value.main}</dd>
            {figure.value.other ? (
              <dd className="text-sm text-muted-foreground tabular-nums">{figure.value.other}</dd>
            ) : null}
          </div>
        ))}
      </dl>
      {stats.unpricedQuantity > 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">
          {pluralize(stats.unpricedQuantity, "item was", "items were")} bought without a price, so
          they don&apos;t count towards the cost. Add the price in Purchases.
        </p>
      ) : null}
    </section>
  );
}
