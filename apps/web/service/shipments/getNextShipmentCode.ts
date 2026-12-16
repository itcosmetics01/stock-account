import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** The code the next shipment gets when none is typed: "S4" after S1–S3. */
export const getNextShipmentCode = (signal?: AbortSignal) =>
  apiClient.get<{ code: string }>("/shipments/next-code", { signal });

export const useNextShipmentCode = () =>
  useQuery({
    queryKey: QUERY_KEYS.shipments.nextCode,
    queryFn: async ({ signal }) => (await getNextShipmentCode(signal)).data.code,
  });
