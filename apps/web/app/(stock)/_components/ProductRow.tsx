import { formatBdt, type IProductView } from "@stock-sales/shared";
import Link from "next/link";
import StockStatusBadge from "@/components/shared/badges/StockStatusBadge";
import { cn } from "@/lib/utils";

/** One product in the Stock list. The stock number is the big one. */
export default function ProductRow({ product }: { product: IProductView }) {
  const { stats } = product;
  const isArchived = product.archivedAt !== null;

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
        <p className="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums">
          <span>
            <span className="text-muted-foreground">Cost </span>
            {formatBdt(stats.avgCostBdtPoisha)}
          </span>
          <span>
            <span className="text-muted-foreground">Price </span>
            {formatBdt(product.sellPriceBdtPoisha)}
          </span>
          <span>
            <span className="text-muted-foreground">Profit </span>
            {formatBdt(stats.marginBdtPoisha)}
          </span>
        </p>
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
