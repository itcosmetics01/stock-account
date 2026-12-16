import { formatShortDate, type IProductHistoryEvent } from "@stock-sales/shared";
import {
  ClipboardCheckIcon,
  PackagePlusIcon,
  ShoppingCartIcon,
  Undo2Icon,
  type LucideIcon,
} from "lucide-react";
import { cn, formatSignedCount } from "@/lib/utils";

const KIND_ICONS: Record<IProductHistoryEvent["kind"], LucideIcon> = {
  PURCHASE: PackagePlusIcon,
  SALE: ShoppingCartIcon,
  RETURN: Undo2Icon,
  ADJUSTMENT: ClipboardCheckIcon,
};

/** The latest events that changed the stock: bought, sold, returned, counted. */
export default function ProductHistory({ history }: { history: readonly IProductHistoryEvent[] }) {
  return (
    <section aria-labelledby="product-history">
      <h2 id="product-history" className="mb-2 text-xl font-semibold">
        History
      </h2>
      {history.length === 0 ? (
        <p className="text-base text-muted-foreground">
          Nothing yet. Add stock to record what you bought.
        </p>
      ) : (
        <ol className="divide-y rounded-2xl border">
          {history.map((event) => {
            const Icon = KIND_ICONS[event.kind];
            return (
              <li key={`${event.kind}-${event.id}`} className="flex items-center gap-3 px-4 py-3">
                <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base">{event.label}</p>
                  <p className="text-sm text-muted-foreground">{formatShortDate(event.date)}</p>
                </div>
                <span
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    event.stockChange < 0 && "text-muted-foreground",
                  )}
                >
                  {formatSignedCount(event.stockChange)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
