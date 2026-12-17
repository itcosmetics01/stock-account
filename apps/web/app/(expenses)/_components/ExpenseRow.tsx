"use client";

import { EXPENSE_TYPE_LABELS, formatShortDate, type IExpenseView } from "@stock-sales/shared";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";

/**
 * One expense, in taka and euros. Paid in euros: the euros, then the taka at its own rate.
 * Paid in taka: the currency chosen under More first. Tap to edit.
 */
export default function ExpenseRow({
  expense,
  onEdit,
}: {
  expense: IExpenseView;
  onEdit: () => void;
}) {
  const { fromEuros, fromTaka } = useMoneyFormat();
  const amount =
    expense.currency === "EUR" && expense.eurToBdt
      ? fromEuros(expense.amountMinor, { rate: expense.eurToBdt })
      : fromTaka(expense.amountMinor);

  return (
    <button
      type="button"
      onClick={onEdit}
      className="block w-full rounded-2xl border px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-lg font-semibold">{EXPENSE_TYPE_LABELS[expense.type]}</span>
        <span className="shrink-0 text-lg font-bold tabular-nums">{amount.main}</span>
      </span>
      <span className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <span className="truncate">
          {[formatShortDate(expense.spentOn), expense.notes].filter(Boolean).join(" · ")}
        </span>
        {amount.other ? <span className="shrink-0 tabular-nums">{amount.other}</span> : null}
      </span>
    </button>
  );
}
