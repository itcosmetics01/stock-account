import type { ILoginInput, IMeView } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/utils/apiClient";

/** Signs in. The API sets the httpOnly session cookie. */
export const login = (input: ILoginInput) => apiClient.post<IMeView>("/auth/login", input);

/** The form shows errors ("Wrong email or password") above its button instead of a toast. */
export const useLogin = () =>
  useMutation({
    mutationFn: login,
    meta: { successToast: false, errorToast: false },
  });
