"use client";

import { formatShortDate, PAYMENT_METHOD_LABELS, type ISaleView } from "@stock-sales/shared";
import { CheckIcon } from "lucide-react";
import Money from "@/components/shared/Money";
import { Button } from "@/components/ui/button";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import DeliveryStatusBadge from "./DeliveryStatusBadge";
import PaymentStatusBadge from "./PaymentStatusBadge";

interface ISaleRowProps {
  sale: ISaleView;
  onEdit: () => void;
  onMarkPaid: () => void;
}

/** One sale: customer, product × quantity, total and profit (taka and euros), statuses. Tap to edit. */
export default function SaleRow({ sale, onEdit, onMarkPaid }: ISaleRowProps) {
  const { fromTaka } = useMoneyFormat();
  const customer = sale.customerName ?? sale.customerPhone ?? "No customer name";
  const total = fromTaka(sale.totalBdtPoisha);

  return (
    <div className="rounded-2xl border">
      <button
        type="button"
        onClick={onEdit}
        className="block w-full rounded-2xl px-4 pt-3 pb-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="truncate text-lg font-semibold">{customer}</span>
          <span className="shrink-0 text-sm text-muted-foreground">
            {formatShortDate(sale.soldOn)}
          </span>
        </span>
        <span className="block truncate text-base text-muted-foreground">
          {sale.productName} × {sale.quantity}
        </span>
        <span className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="tabular-nums">
            <Money money={total} className="text-2xl font-bold" />
          </span>
          <span className="text-sm tabular-nums">
            {sale.profitBdtPoisha === null ? (
              "Profit unknown"
            ) : (
              <>
                Profit <Money money={fromTaka(sale.profitBdtPoisha)} />
              </>
            )}
          </span>
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <PaymentStatusBadge status={sale.paymentStatus} />
          <DeliveryStatusBadge status={sale.deliveryStatus} />
          {sale.paymentMethod ? (
            <span className="text-sm text-muted-foreground">
              {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
            </span>
          ) : null}
        </span>
      </button>
      {sale.paymentStatus === "PENDING" ? (
        <div className="px-4 pb-3">
          {/* The name starts with the visible "Paid", so voice control users can say it. */}
          <Button
            variant="outline"
            className="w-full"
            aria-label={`Paid: ${customer}, ${total.main}`}
            onClick={onMarkPaid}
          >
            <CheckIcon aria-hidden data-icon="inline-start" />
            Paid
          </Button>
        </div>
      ) : null}
    </div>
  );
}
