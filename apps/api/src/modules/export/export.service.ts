import { resolvePeriodQuery, summarizePeriod, todayIsoDate } from "@stock-sales/shared";
import { prisma } from "../../lib/prisma.js";
import { LedgerService } from "../../services/ledger.service.js";
import { dateRangeFilter } from "../../utils/dbValues.js";
import { toExpenseView } from "../expense/expense.mapper.js";
import { toProductView } from "../product/product.mapper.js";
import { toPurchaseView } from "../purchase/purchase.mapper.js";
import { toSaleView } from "../sale/sale.mapper.js";
import { toShipmentView } from "../shipment/shipment.mapper.js";
import { toSummaryView } from "../summary/summary.mapper.js";
import type { IExportFile, IPeriodQuery } from "./export.interface.js";
import { buildWorkbook } from "./export.workbook.js";

export const XLSX_CONTENT_TYPE =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** The Excel export. Stock is "now"; sales, purchases, shipments and expenses use the period. */
const build = async (businessId: string, query: IPeriodQuery): Promise<IExportFile> => {
  const { period, preset } = resolvePeriodQuery(query);
  const active = { businessId, deletedAt: null };
  const productName = { product: { select: { name: true } } };

  const [ledger, products, sales, purchases, shipments, expenses] = await Promise.all([
    LedgerService.load(businessId),
    prisma.product.findMany({ where: { businessId }, orderBy: { name: "asc" } }),
    prisma.sale.findMany({
      where: { ...active, soldOn: dateRangeFilter(period) },
      include: productName,
      orderBy: [{ soldOn: "asc" }, { createdAt: "asc" }],
    }),
    prisma.purchase.findMany({
      where: { ...active, purchasedOn: dateRangeFilter(period) },
      include: { ...productName, shipment: { select: { code: true } } },
      orderBy: [{ purchasedOn: "asc" }, { createdAt: "asc" }],
    }),
    prisma.shipment.findMany({
      where: { ...active, sentOn: dateRangeFilter(period) },
      orderBy: [{ sentOn: "asc" }, { createdAt: "asc" }],
    }),
    prisma.expense.findMany({
      where: { ...active, spentOn: dateRangeFilter(period) },
      orderBy: [{ spentOn: "asc" }, { createdAt: "asc" }],
    }),
  ]);

  const { computed } = ledger;
  const purchaseCounts = new Map<string, number>();
  for (const purchase of ledger.input.purchases) {
    if (purchase.shipmentId !== null) {
      purchaseCounts.set(purchase.shipmentId, (purchaseCounts.get(purchase.shipmentId) ?? 0) + 1);
    }
  }

  const workbook = buildWorkbook({
    businessName: ledger.business.name,
    period,
    eurToBdt: ledger.business.eurToBdt,
    summary: toSummaryView(summarizePeriod(ledger.input, period, computed), period, preset),
    products: products.map((product) => toProductView(product, computed.products.get(product.id))),
    sales: sales.map((sale) => toSaleView(sale, computed.sales.get(sale.id))),
    purchases: purchases.map((purchase) =>
      toPurchaseView(purchase, computed.purchases.get(purchase.id)),
    ),
    shipments: shipments.map((shipment) =>
      toShipmentView(
        shipment,
        computed.shipments.get(shipment.id),
        purchaseCounts.get(shipment.id) ?? 0,
      ),
    ),
    expenses: expenses.map(toExpenseView),
  });

  const range =
    period.from || period.to ? `${period.from ?? "start"}-to-${period.to ?? "now"}` : "all-time";
  return {
    filename: `stock-sales-${range}-${todayIsoDate()}.xlsx`,
    buffer: Buffer.from(await workbook.xlsx.writeBuffer()),
  };
};

export const ExportService = { build };
