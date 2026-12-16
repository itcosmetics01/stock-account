import { useMutation } from "@tanstack/react-query";
import { apiClient } from "@/utils/apiClient";

export const logout = () => apiClient.post<null>("/auth/logout");

/** Signs out, then reloads on /login so nothing from the session stays in memory. */
export const useLogout = () =>
  useMutation({
    mutationFn: logout,
    meta: { successToast: false },
    onSuccess: () => window.location.replace(new URL("/login", window.location.origin)),
  });
