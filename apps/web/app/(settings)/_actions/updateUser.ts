import type { IUpdateUserFormValues, IUserView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient, apiPath } from "@/utils/apiClient";

/** Changes someone's name, role or password (owner only). */
export const updateUser = ({ id, input }: { id: string; input: IUpdateUserFormValues }) =>
  apiClient.patch<IUserView>(apiPath`/users/${id}`, input);

/** Your own name or role shows in the app too, so "me" refreshes as well. */
export const useUpdateUser = () =>
  useMutation({
    mutationFn: updateUser,
    meta: { invalidates: [QUERY_KEYS.users, QUERY_KEYS.me] },
  });
