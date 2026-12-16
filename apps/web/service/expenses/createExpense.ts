import type { ICreateExpenseFormValues, IExpenseView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

export const createExpense = (input: ICreateExpenseFormValues) =>
  apiClient.post<IExpenseView>("/expenses", input);

/** Expenses come off net profit. */
export const useCreateExpense = () =>
  useMutation({
    mutationFn: createExpense,
    meta: { invalidates: [QUERY_KEYS.expenses.all, QUERY_KEYS.summary.all] },
  });
