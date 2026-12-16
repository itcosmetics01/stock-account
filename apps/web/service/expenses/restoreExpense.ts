import type { IExpenseView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Undoes a delete (owner only). */
export const restoreExpense = (id: string) =>
  apiClient.post<IExpenseView>(apiPath`/expenses/${id}/restore`);

export const useRestoreExpense = () =>
  useMutation({
    mutationFn: restoreExpense,
    meta: { invalidates: [QUERY_KEYS.expenses.all, QUERY_KEYS.summary.all] },
  });
