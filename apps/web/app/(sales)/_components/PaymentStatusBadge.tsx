import type { IPaymentStatus } from "@stock-sales/shared";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Paid / Unpaid. */
export default function PaymentStatusBadge({ status }: { status: IPaymentStatus }) {
  return (
    <Badge
      className={cn(
        "h-6 px-2.5 text-sm",
        status === "PAID"
          ? "bg-success/15 text-success ring-1 ring-success/30"
          : "bg-warning/15 text-warning ring-1 ring-warning/40",
      )}
    >
      {status === "PAID" ? "Paid" : "Unpaid"}
    </Badge>
  );
}
