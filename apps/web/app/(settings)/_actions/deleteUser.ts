import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Removes someone's access for good (owner only; you can't remove yourself). */
export const deleteUser = (id: string) => apiClient.delete<{ id: string }>(apiPath`/users/${id}`);

export const useDeleteUser = () =>
  useMutation({
    mutationFn: deleteUser,
    meta: { invalidates: [QUERY_KEYS.users] },
  });
