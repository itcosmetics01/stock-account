import type { IShipmentView, IUpdateShipmentFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { LEDGER_QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

export const updateShipment = ({ id, input }: { id: string; input: IUpdateShipmentFormValues }) =>
  apiClient.patch<IShipmentView>(apiPath`/shipments/${id}`, input);

/** Shipping and customs are spread over the shipment's purchases, so every cost can move. */
export const useUpdateShipment = () =>
  useMutation({
    mutationFn: updateShipment,
    meta: { invalidates: LEDGER_QUERY_KEYS },
  });
