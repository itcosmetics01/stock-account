import { expenseInBdtPoisha, roundMinor } from "@stock-sales/shared";
import type { Expense } from "../../generated/prisma/client.js";
import { decimalToNumberOrNull, fromDbDate } from "../../utils/dbValues.js";
import type { IExpenseView } from "./expense.interface.js";

export const toExpenseView = (expense: Expense): IExpenseView => {
  const eurToBdt = decimalToNumberOrNull(expense.eurToBdt);
  const spentOn = fromDbDate(expense.spentOn);
  return {
    id: expense.id,
    type: expense.type,
    amountMinor: expense.amountMinor,
    currency: expense.currency,
    eurToBdt,
    amountBdtPoisha: roundMinor(
      expenseInBdtPoisha({
        id: expense.id,
        amountMinor: expense.amountMinor,
        currency: expense.currency,
        eurToBdt,
        spentOn,
      }),
    ),
    spentOn,
    notes: expense.notes,
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  };
};
