import type { ISettingsView, IUpdateSettingsFormValues } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/queryKeys";
import { apiClient } from "@/utils/apiClient";

/** Owner only. A new rate is used for new entries; past entries keep their own rate. */
export const updateSettings = (input: IUpdateSettingsFormValues) =>
  apiClient.patch<ISettingsView>("/settings", input);

/** The low-stock threshold changes which products show as Low. */
export const useUpdateSettings = () =>
  useMutation({
    mutationFn: updateSettings,
    meta: { invalidates: [QUERY_KEYS.me, QUERY_KEYS.products.all, QUERY_KEYS.summary.all] },
  });
