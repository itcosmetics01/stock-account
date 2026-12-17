"use client";

import { formatRate } from "@stock-sales/shared";
import { useId } from "react";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import { useDisplayCurrency } from "@/hooks/useDisplayCurrency";
import { useTheme } from "@/hooks/useTheme";
import { useMe } from "@/service/session/getMe";
import { CURRENCY_OPTIONS, THEME_OPTIONS } from "../_config/displayOptions";

/** Light or dark, and taka or euros first. Kept on this device, so each phone can differ. */
export default function DisplaySettings() {
  const headingId = useId();
  const themeLabelId = useId();
  const themeHintId = useId();
  const currencyLabelId = useId();
  const currencyHintId = useId();
  const { preference, setPreference } = useTheme();
  const { currency, setCurrency } = useDisplayCurrency();
  const eurToBdt = useMe().data?.business.eurToBdt;

  return (
    <section aria-labelledby={headingId} className="mt-8">
      <h2 id={headingId} className="text-xl font-semibold">
        Display
      </h2>
      <p className="text-sm text-muted-foreground">Saved on this device</p>
      <div className="mt-3 flex flex-col gap-6 rounded-2xl border p-4">
        <div>
          <p id={themeLabelId} className="text-lg font-semibold">
            Theme
          </p>
          <ChoiceChips
            aria-labelledby={themeLabelId}
            aria-describedby={themeHintId}
            options={THEME_OPTIONS}
            value={preference}
            onChange={(next) => {
              if (next) setPreference(next);
            }}
            className="mt-2"
          />
          <p id={themeHintId} className="mt-2 text-sm text-muted-foreground">
            Auto follows this device&apos;s light or dark setting.
          </p>
        </div>
        <div>
          <p id={currencyLabelId} className="text-lg font-semibold">
            Currency
          </p>
          <ChoiceChips
            aria-labelledby={currencyLabelId}
            aria-describedby={currencyHintId}
            options={CURRENCY_OPTIONS}
            value={currency}
            onChange={(next) => {
              if (next) setCurrency(next);
            }}
            className="mt-2"
          />
          <p id={currencyHintId} className="mt-2 text-sm text-muted-foreground">
            Amounts show in both currencies. Euros use the rate in Settings
            {eurToBdt ? ` (€1 = ${formatRate(eurToBdt)})` : ""}, or the rate saved with a purchase,
            shipment or expense. You still type prices in taka.
          </p>
        </div>
      </div>
    </section>
  );
}
