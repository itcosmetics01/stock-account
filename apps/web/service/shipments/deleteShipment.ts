import type { IDeletedView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Owner only, and only once no purchase uses it. Undo with `restoreShipment`. */
export const deleteShipment = (id: string) =>
  apiClient.delete<IDeletedView>(apiPath`/shipments/${id}`);

/** The caller shows the "Shipment deleted · Undo" toast. */
export const useDeleteShipment = () =>
  useMutation({
    mutationFn: deleteShipment,
    meta: { invalidates: LEDGER_QUERY_KEYS, successToast: false },
  });
