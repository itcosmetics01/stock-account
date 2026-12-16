import { formatBdt, type IProductView } from "@stock-sales/shared";
import { pluralize } from "@/lib/utils";

/** Cost each, sells for, profit each, bought, sold and stock value. */
export default function ProductStats({ product }: { product: IProductView }) {
  const { stats } = product;
  const figures = [
    { label: "Cost each", value: formatBdt(stats.avgCostBdtPoisha) },
    { label: "Sells for", value: formatBdt(product.sellPriceBdtPoisha) },
    { label: "Profit each", value: formatBdt(stats.marginBdtPoisha) },
    { label: "Bought", value: stats.purchased.toLocaleString("en-IN") },
    { label: "Sold", value: stats.sold.toLocaleString("en-IN") },
    { label: "Stock value", value: formatBdt(stats.stockValueBdtPoisha) },
  ];

  return (
    <section aria-label="Figures">
      <dl className="grid grid-cols-3 gap-x-4 gap-y-4 rounded-2xl border p-4">
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-sm text-muted-foreground">{figure.label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{figure.value}</dd>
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
