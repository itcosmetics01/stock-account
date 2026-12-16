import type { IStockStatus } from "@stock-sales/shared";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** "Low" or "Out" next to a product. Nothing when there is enough stock. */
export default function StockStatusBadge({
  status,
  className,
}: {
  status: IStockStatus;
  className?: string;
}) {
  if (status === "in_stock") return null;
  return (
    <Badge
      className={cn(
        "h-6 px-2.5 text-sm",
        status === "out"
          ? "bg-destructive text-background"
          : "bg-warning/15 text-warning ring-1 ring-warning/40",
        className,
      )}
    >
      {status === "out" ? "Out" : "Low"}
    </Badge>
  );
}
