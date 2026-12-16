import type { IUserView } from "@stock-sales/shared";
import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Everyone who can sign in to the business, oldest first (owner only). */
export const getUsers = (signal?: AbortSignal) => apiClient.get<IUserView[]>("/users", { signal });

export const useUsers = (enabled: boolean) =>
  useQuery({
    queryKey: QUERY_KEYS.users,
    queryFn: async ({ signal }) => (await getUsers(signal)).data,
    enabled,
  });
