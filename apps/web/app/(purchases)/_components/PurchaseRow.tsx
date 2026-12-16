import { formatBdt, formatEur, formatShortDate, type IPurchaseView } from "@stock-sales/shared";

/** One purchase: product × quantity, price, shop, shipment and the landed cost. Tap to edit. */
export default function PurchaseRow({
  purchase,
  onEdit,
}: {
  purchase: IPurchaseView;
  onEdit: () => void;
}) {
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
        <span className="shrink-0 text-lg font-bold tabular-nums">
          {formatEur(purchase.totalEurCents, "No price")}
        </span>
      </span>
      <span className="block truncate text-sm text-muted-foreground">{details.join(" · ")}</span>
      <span className="mt-1 block text-sm tabular-nums">
        {purchase.unitPriceEurCents === null ? (
          <span className="font-medium text-warning">Add the price to know the cost</span>
        ) : (
          <>
            {formatEur(purchase.unitPriceEurCents)} each · lands at{" "}
            <span className="font-semibold">{formatBdt(purchase.landedUnitCostBdtPoisha)}</span>{" "}
            each
          </>
        )}
      </span>
    </button>
  );
}
