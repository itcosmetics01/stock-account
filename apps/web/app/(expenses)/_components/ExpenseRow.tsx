import {
  EXPENSE_TYPE_LABELS,
  formatBdt,
  formatEur,
  formatShortDate,
  type IExpenseView,
} from "@stock-sales/shared";

/** One expense, in the currency it was paid in. Tap to edit. */
export default function ExpenseRow({
  expense,
  onEdit,
}: {
  expense: IExpenseView;
  onEdit: () => void;
}) {
  const isEuro = expense.currency === "EUR";

  return (
    <button
      type="button"
      onClick={onEdit}
      className="block w-full rounded-2xl border px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex items-baseline justify-between gap-3">
        <span className="truncate text-lg font-semibold">{EXPENSE_TYPE_LABELS[expense.type]}</span>
        <span className="shrink-0 text-lg font-bold tabular-nums">
          {isEuro ? formatEur(expense.amountMinor) : formatBdt(expense.amountMinor)}
        </span>
      </span>
      <span className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <span className="truncate">
          {[formatShortDate(expense.spentOn), expense.notes].filter(Boolean).join(" · ")}
        </span>
        {isEuro ? (
          <span className="shrink-0 tabular-nums">{formatBdt(expense.amountBdtPoisha)}</span>
        ) : null}
      </span>
    </button>
  );
}
