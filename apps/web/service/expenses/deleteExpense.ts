import type { IDeletedView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Owner only. Undo with `restoreExpense`. */
export const deleteExpense = (id: string) =>
  apiClient.delete<IDeletedView>(apiPath`/expenses/${id}`);

/** The caller shows the "Expense deleted · Undo" toast. */
export const useDeleteExpense = () =>
  useMutation({
    mutationFn: deleteExpense,
    meta: { invalidates: [QUERY_KEYS.expenses.all, QUERY_KEYS.summary.all], successToast: false },
  });
