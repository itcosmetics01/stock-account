import type { ICreateShipmentFormValues, IShipmentView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

export const createShipment = (input: ICreateShipmentFormValues) =>
  apiClient.post<IShipmentView>("/shipments", input);

export const useCreateShipment = () =>
  useMutation({
    mutationFn: createShipment,
    meta: { invalidates: [QUERY_KEYS.shipments.all] },
  });
