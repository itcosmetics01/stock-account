import type { IShipmentView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Every shipment, newest first, with goods value, shipping % and customs per €100. */
export const getShipments = (signal?: AbortSignal) =>
  apiClient.get<IShipmentView[]>("/shipments", { signal });

export const useShipments = () =>
  useQuery({
    queryKey: QUERY_KEYS.shipments.list,
    queryFn: async ({ signal }) => (await getShipments(signal)).data,
  });
