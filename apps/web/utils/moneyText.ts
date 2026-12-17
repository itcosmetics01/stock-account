/**
 * Amounts in both currencies: { main: "৳1,500", other: "€10.56" }.
 *
 * - Kept in taka (prices, sales, costs, profit): the currency chosen under More comes first.
 * - Kept in euros (purchase prices, shipping, euro expenses): euros come first, as they were paid.
 *
 * Rates are taka per €1. Screens use these through `useMoneyFormat`, which knows the choice
 * and the rate in Settings.
 */
import { bdtToEurCents, eurCentsToBdtPoisha, formatBdt, formatEur } from "@stock-sales/shared";
import type { IDisplayCurrency, IMoneyText } from "@/lib/types";

const isUnknown = (amount: number | null | undefined): amount is null | undefined =>
  amount == null || Number.isNaN(amount);

/** An amount kept in taka. Taka only while there's no rate to convert with. */
export function moneyTextFromTaka(
  poisha: number | null | undefined,
  first: IDisplayCurrency,
  eurToBdt: number | undefined,
  fallback = "—",
): IMoneyText {
  if (isUnknown(poisha)) return { main: fallback, other: null };
  const taka = formatBdt(poisha);
  if (!eurToBdt) return { main: taka, other: null };
  const euros = formatEur(bdtToEurCents(poisha, eurToBdt));
  return first === "EUR" ? { main: euros, other: taka } : { main: taka, other: euros };
}

/** An amount kept in euros, with the taka it came to at its own rate. */
export function moneyTextFromEuros(
  cents: number | null | undefined,
  eurToBdt: number,
  fallback = "—",
): IMoneyText {
  if (isUnknown(cents)) return { main: fallback, other: null };
  return { main: formatEur(cents), other: formatBdt(eurCentsToBdtPoisha(cents, eurToBdt)) };
}

/** Both on one line, for labels and running text: "৳1,500 (€10.56)". */
export const formatMoneyText = ({ main, other }: IMoneyText): string =>
  other ? `${main} (${other})` : main;
