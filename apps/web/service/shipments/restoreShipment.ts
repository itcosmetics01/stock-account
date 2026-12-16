import type { IShipmentView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Undoes a delete (owner only). */
export const restoreShipment = (id: string) =>
  apiClient.post<IShipmentView>(apiPath`/shipments/${id}/restore`);

export const useRestoreShipment = () =>
  useMutation({
    mutationFn: restoreShipment,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
