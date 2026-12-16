import type { IDeliveryStatus } from "@stock-sales/shared";
import { Badge } from "@/components/ui/badge";

const LABELS: Record<IDeliveryStatus, string> = {
  PENDING: "To deliver",
  DELIVERED: "Delivered",
  RETURNED: "Returned",
};

/** To deliver / Delivered / Returned. */
export default function DeliveryStatusBadge({ status }: { status: IDeliveryStatus }) {
  return (
    <Badge variant={status === "PENDING" ? "outline" : "secondary"} className="h-6 px-2.5 text-sm">
      {LABELS[status]}
    </Badge>
  );
}
