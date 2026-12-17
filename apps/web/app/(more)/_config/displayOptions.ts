import type { IChoiceOption, IDisplayCurrency, IThemePreference } from "@/lib/types";

/** The theme choices under More → Display. "Auto" follows the device's own setting. */
export const THEME_OPTIONS: readonly IChoiceOption<IThemePreference>[] = [
  { value: "system", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Which currency comes first, under More → Display. Amounts always show in both. */
export const CURRENCY_OPTIONS: readonly IChoiceOption<IDisplayCurrency>[] = [
  { value: "BDT", label: "Taka first" },
  { value: "EUR", label: "Euro first" },
];
