import type { IMeView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** The signed-in user and their business: name, current rate, low-stock threshold. */
export const getMe = (signal?: AbortSignal) => apiClient.get<IMeView>("/auth/me", { signal });

export const useMe = () =>
  useQuery({
    queryKey: QUERY_KEYS.me,
    queryFn: async ({ signal }) => (await getMe(signal)).data,
    staleTime: 5 * 60_000,
  });
