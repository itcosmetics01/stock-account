import type { IPeriodPreset } from "../dates.js";

/** `GET /summary`. Amounts are whole poisha; `display` has them formatted for cards. */
export interface ISummaryView {
  period: {
    preset: IPeriodPreset | null;
    from: string | null;
    to: string | null;
  };
  revenueBdtPoisha: number;
  cogsBdtPoisha: number;
  grossProfitBdtPoisha: number;
  expensesBdtPoisha: number;
  netProfitBdtPoisha: number;
  salesCount: number;
  itemsSold: number;
  salesMissingCost: number;
  revenueMissingCostBdtPoisha: number;
  unpaidBdtPoisha: number;
  unpaidCount: number;
  toDeliverCount: number;
  itemsInStock: number;
  stockValueBdtPoisha: number;
  productsMissingCost: number;
  cashSpent: {
    goodsBdtPoisha: number;
    shippingBdtPoisha: number;
    customsBdtPoisha: number;
    expensesBdtPoisha: number;
    totalBdtPoisha: number;
  };
  display: {
    netProfit: string;
    revenue: string;
    grossProfit: string;
    expenses: string;
    unpaid: string;
    stockValue: string;
    cashSpent: string;
  };
}
