import {
  formatBdt,
  formatEur,
  formatShortDate,
  SHIPMENT_METHOD_LABELS,
  SHIPMENT_STATUS_LABELS,
  type IShipmentView,
} from "@stock-sales/shared";
import { Badge } from "@/components/ui/badge";
import { pluralize } from "@/lib/utils";

/** One shipment: goods value, shipping % and customs per €100. Tap to edit. */
export default function ShipmentRow({
  shipment,
  onEdit,
}: {
  shipment: IShipmentView;
  onEdit: () => void;
}) {
  const figures = [
    { label: "Goods", value: formatEur(shipment.goodsEurCents) },
    { label: "Shipping", value: `${shipment.shippingPercent.toFixed(1)}%` },
    { label: "Customs / €100", value: formatBdt(shipment.customsPer100EurBdtPoisha) },
  ];

  return (
    <button
      type="button"
      onClick={onEdit}
      className="block w-full rounded-2xl border px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-center justify-between gap-3">
        <span className="text-2xl font-bold">{shipment.code}</span>
        <Badge
          variant={shipment.status === "ARRIVED" ? "secondary" : "outline"}
          className="h-6 px-2.5 text-sm"
        >
          {SHIPMENT_STATUS_LABELS[shipment.status]}
        </Badge>
      </span>
      <span className="block text-sm text-muted-foreground">
        {SHIPMENT_METHOD_LABELS[shipment.method]} · sent {formatShortDate(shipment.sentOn)} ·{" "}
        {pluralize(shipment.itemCount, "item")}
      </span>
      <span className="mt-2 grid grid-cols-3 gap-2">
        {figures.map((figure) => (
          <span key={figure.label}>
            <span className="block text-xs text-muted-foreground">{figure.label}</span>
            <span className="block text-base font-semibold tabular-nums">{figure.value}</span>
          </span>
        ))}
      </span>
    </button>
  );
}
