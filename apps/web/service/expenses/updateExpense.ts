import type { IExpenseView, IUpdateExpenseFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

export const updateExpense = ({ id, input }: { id: string; input: IUpdateExpenseFormValues }) =>
  apiClient.patch<IExpenseView>(apiPath`/expenses/${id}`, input);

export const useUpdateExpense = () =>
  useMutation({
    mutationFn: updateExpense,
    meta: { invalidates: [QUERY_KEYS.expenses.all, QUERY_KEYS.summary.all] },
  });
