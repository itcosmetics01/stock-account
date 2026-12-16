import type { ISaleView, IUpdateSaleStatusInput } from "@stock-sales/shared";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";
import { showUndoToast } from "@/utils/undoToast";
import type { ISalesPage } from "./getSales";

/** The quick Paid / Delivered buttons: changes only the statuses. */
export const updateSaleStatus = ({ id, input }: { id: string; input: IUpdateSaleStatusInput }) =>
  apiClient.patch<ISaleView>(apiPath`/sales/${id}/status`, input);

interface IUpdateSaleStatusVariables {
  /** The sale as shown, before the change. */
  sale: ISaleView;
  input: IUpdateSaleStatusInput;
}

/**
 * Changes a sale's status at once on screen (optimistic), rolls back if the API refuses, and
 * offers Undo after marking a sale paid.
 */
export const useUpdateSaleStatus = () => {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ sale, input }: IUpdateSaleStatusVariables) =>
      updateSaleStatus({ id: sale.id, input }),
    meta: {
      invalidates: [QUERY_KEYS.sales.all, QUERY_KEYS.summary.all],
      successToast: false,
    },
    onMutate: async ({ sale, input }) => {
      const listKey = { queryKey: QUERY_KEYS.sales.lists };
      await queryClient.cancelQueries(listKey);
      const snapshot = queryClient.getQueriesData<InfiniteData<ISalesPage>>(listKey);
      queryClient.setQueriesData<InfiniteData<ISalesPage>>(listKey, (data) =>
        data
          ? {
              ...data,
              pages: data.pages.map((page) => ({
                ...page,
                data: page.data.map((row) => (row.id === sale.id ? { ...row, ...input } : row)),
              })),
            }
          : data,
      );
      return { snapshot };
    },
    onError: (_error, _variables, context) => {
      for (const [queryKey, data] of context?.snapshot ?? []) {
        queryClient.setQueryData(queryKey, data);
      }
    },
    onSuccess: (_result, { sale, input }) => {
      if (input.paymentStatus !== "PAID" || sale.paymentStatus !== "PENDING") return;
      showUndoToast("Marked as paid", () =>
        mutation.mutate({
          sale: { ...sale, ...input },
          input: { paymentStatus: "PENDING", paymentMethod: sale.paymentMethod },
        }),
      );
    },
  });

  return mutation;
};
