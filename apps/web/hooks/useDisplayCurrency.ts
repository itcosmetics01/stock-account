import { useSyncExternalStore } from "react";
import type { IDisplayCurrency } from "@/lib/types";
import { createDevicePreference } from "@/utils/devicePreference";

export const DISPLAY_CURRENCIES = ["BDT", "EUR"] as const satisfies readonly IDisplayCurrency[];

/** Which currency comes first for amounts kept in taka, chosen under More and kept on this device. */
const displayCurrency = createDevicePreference<IDisplayCurrency>({
  key: "stock-sales:currency",
  values: DISPLAY_CURRENCIES,
  fallback: "BDT",
});

interface IUseDisplayCurrency {
  currency: IDisplayCurrency;
  setCurrency: (currency: IDisplayCurrency) => void;
}

/** The currency that comes first on this device. Format amounts with useMoneyFormat, which uses it. */
export function useDisplayCurrency(): IUseDisplayCurrency {
  const currency = useSyncExternalStore(
    displayCurrency.subscribe,
    displayCurrency.read,
    (): IDisplayCurrency => "BDT",
  );
  return { currency, setCurrency: displayCurrency.write };
}
