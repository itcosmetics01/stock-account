"use client";

import { formatShortDate, type IPurchaseView } from "@stock-sales/shared";
import Money from "@/components/shared/Money";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";

/**
 * One purchase: product × quantity, price, shop, shipment and the landed cost, in euros and taka
 * at the purchase's own rate. Tap to edit.
 */
export default function PurchaseRow({
  purchase,
  onEdit,
}: {
  purchase: IPurchaseView;
  onEdit: () => void;
}) {
  const { fromEuros, fromTaka } = useMoneyFormat();
  const rate = purchase.eurToBdt;
  const total = fromEuros(purchase.totalEurCents, { rate, fallback: "No price" });
  const details = [
    purchase.shop,
    purchase.shipmentCode ? `Shipment ${purchase.shipmentCode}` : null,
    formatShortDate(purchase.purchasedOn),
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onEdit}
      className="block w-full rounded-2xl border px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-lg font-semibold">
          {purchase.productName} × {purchase.quantity}
        </span>
        <span className="shrink-0 text-lg font-bold tabular-nums">{total.main}</span>
      </span>
      <span className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <span className="truncate">{details.join(" · ")}</span>
        {total.other ? <span className="shrink-0 tabular-nums">{total.other}</span> : null}
      </span>
      {purchase.unitPriceEurCents === null ? (
        <span className="mt-1 block text-sm font-medium text-warning">
          Add the price to know the cost
        </span>
      ) : (
        // Two halves that each stay on one line, so a long line wraps after the "·".
        <span className="mt-1 flex flex-wrap gap-x-1 text-sm tabular-nums">
          <span className="whitespace-nowrap">
            <Money money={fromEuros(purchase.unitPriceEurCents, { rate })} /> each ·
          </span>
          <span className="whitespace-nowrap">
            lands at{" "}
            <Money
              money={fromTaka(purchase.landedUnitCostBdtPoisha, { rate })}
              className="font-semibold"
            />{" "}
            each
          </span>
        </span>
      )}
    </button>
  );
}
