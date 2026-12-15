import {
  formatBdt,
  type IPeriod,
  type IPeriodPreset,
  type IPeriodSummary,
  roundMinor,
} from "@stock-sales/shared";
import type { ISummaryView } from "./summary.interface.js";

export const toSummaryView = (
  summary: IPeriodSummary,
  period: IPeriod,
  preset: IPeriodPreset | null,
): ISummaryView => ({
  period: { preset, from: period.from, to: period.to },
  revenueBdtPoisha: roundMinor(summary.revenueBdtPoisha),
  cogsBdtPoisha: roundMinor(summary.cogsBdtPoisha),
  grossProfitBdtPoisha: roundMinor(summary.grossProfitBdtPoisha),
  expensesBdtPoisha: roundMinor(summary.expensesBdtPoisha),
  netProfitBdtPoisha: roundMinor(summary.netProfitBdtPoisha),
  salesCount: summary.salesCount,
  itemsSold: summary.itemsSold,
  salesMissingCost: summary.salesMissingCost,
  revenueMissingCostBdtPoisha: roundMinor(summary.revenueMissingCostBdtPoisha),
  unpaidBdtPoisha: roundMinor(summary.unpaidBdtPoisha),
  unpaidCount: summary.unpaidCount,
  toDeliverCount: summary.toDeliverCount,
  itemsInStock: summary.itemsInStock,
  stockValueBdtPoisha: roundMinor(summary.stockValueBdtPoisha),
  productsMissingCost: summary.productsMissingCost,
  cashSpent: {
    goodsBdtPoisha: roundMinor(summary.cashSpent.goodsBdtPoisha),
    shippingBdtPoisha: roundMinor(summary.cashSpent.shippingBdtPoisha),
    customsBdtPoisha: roundMinor(summary.cashSpent.customsBdtPoisha),
    expensesBdtPoisha: roundMinor(summary.cashSpent.expensesBdtPoisha),
    totalBdtPoisha: roundMinor(summary.cashSpent.totalBdtPoisha),
  },
  display: {
    netProfit: formatBdt(summary.netProfitBdtPoisha),
    revenue: formatBdt(summary.revenueBdtPoisha),
    grossProfit: formatBdt(summary.grossProfitBdtPoisha),
    expenses: formatBdt(summary.expensesBdtPoisha),
    unpaid: formatBdt(summary.unpaidBdtPoisha),
    stockValue: formatBdt(summary.stockValueBdtPoisha),
    cashSpent: formatBdt(summary.cashSpent.totalBdtPoisha),
  },
});
