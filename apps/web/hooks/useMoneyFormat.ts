import type { IMoneyText } from "@/lib/types";
import { useMe } from "@/service/session/getMe";
import { moneyTextFromEuros, moneyTextFromTaka } from "@/utils/moneyText";
import { useDisplayCurrency } from "./useDisplayCurrency";

interface IFromTakaOptions {
  /** The record's own rate (a purchase or shipment). Without it, the rate in Settings. */
  rate?: number;
  /** Shown for an unknown amount. Default "—". */
  fallback?: string;
}

interface IFromEurosOptions {
  /** The record's own rate. */
  rate: number;
  /** Shown for an unknown amount. Default "—". */
  fallback?: string;
}

interface IUseMoneyFormat {
  /** Taka per €1 from Settings, when known. */
  eurToBdt: number | undefined;
  /** An amount kept in taka (prices, sales, costs, profit). The currency chosen under More comes first. */
  fromTaka: (poisha: number | null | undefined, options?: IFromTakaOptions) => IMoneyText;
  /** An amount kept in euros (purchase prices, shipping, euro expenses). Euros come first. */
  fromEuros: (cents: number | null | undefined, options: IFromEurosOptions) => IMoneyText;
}

/**
 * Every amount in both currencies: `{ main, other }` (see utils/moneyText.ts). Show `main`, and
 * `other` beside it: the Money component, formatMoneyText, or a second line on a card.
 *
 * Sales have no rate of their own, so amounts kept in taka convert at the rate in Settings, and
 * changing it changes those euro figures. A purchase, shipment or euro expense converts at its
 * own rate, so what it shows doesn't change, like its cost.
 */
export function useMoneyFormat(): IUseMoneyFormat {
  const { currency } = useDisplayCurrency();
  const eurToBdt = useMe().data?.business.eurToBdt;

  return {
    eurToBdt,
    fromTaka: (poisha, options) =>
      moneyTextFromTaka(poisha, currency, options?.rate ?? eurToBdt, options?.fallback),
    fromEuros: (cents, { rate, fallback }) => moneyTextFromEuros(cents, rate, fallback),
  };
}
