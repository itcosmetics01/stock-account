import type { ICreateUserFormValues, IUserView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Adds someone who can sign in (owner only). There is no public sign-up. */
export const createUser = (input: ICreateUserFormValues) =>
  apiClient.post<IUserView>("/users", input);

export const useCreateUser = () =>
  useMutation({
    mutationFn: createUser,
    meta: { invalidates: [QUERY_KEYS.users] },
  });
