/**
 * The Excel layout: sheets Summary, Stock, Sales, Purchases, Shipments and Expenses, each with a
 * styled, frozen header row. Money cells hold real numbers (taka or euros) with ৳/€ formats.
 */
import {
  DELIVERY_STATUS_LABELS,
  EXPENSE_TYPE_LABELS,
  formatShortDate,
  isoDateToDate,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  SHIPMENT_METHOD_LABELS,
  SHIPMENT_STATUS_LABELS,
  type IPeriod,
} from "@stock-sales/shared";
import ExcelJS from "exceljs";
import type { CellValue, Worksheet } from "exceljs";
import type { IExportData } from "./export.interface.js";

const FORMAT = {
  bdt: '"৳"#,##0;[Red]-"৳"#,##0',
  eur: '"€"#,##0.00;[Red]-"€"#,##0.00',
  rate: "0.00##",
  percent: '0.00"%"',
  integer: "#,##0",
  date: "d mmm yyyy",
} as const;

const INK = "FF111110";
const CONCRETE = "FFD8D8D4";

/** Poisha → taka and cents → euros: Excel cells hold major units. */
const taka = (poisha: number | null): number | null => (poisha === null ? null : poisha / 100);
const euros = (cents: number | null): number | null => (cents === null ? null : cents / 100);
const date = (isoDate: string): Date => isoDateToDate(isoDate);

interface IColumn<TRow> {
  header: string;
  width: number;
  format?: string | ((row: TRow) => string | undefined);
  value: (row: TRow) => CellValue;
}

const styleHeaderRow = (sheet: Worksheet): void => {
  const header = sheet.getRow(1);
  header.height = 22;
  header.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: INK } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: CONCRETE } };
    cell.alignment = { vertical: "middle" };
    cell.border = { bottom: { style: "thin", color: { argb: INK } } };
  });
};

const addTableSheet = <TRow>(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: IColumn<TRow>[],
  rows: readonly TRow[],
): Worksheet => {
  const sheet = workbook.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = columns.map((column) => ({ header: column.header, width: column.width }));

  for (const row of rows) {
    const excelRow = sheet.addRow(columns.map((column) => column.value(row)));
    columns.forEach((column, index) => {
      const format = typeof column.format === "function" ? column.format(row) : column.format;
      if (format) excelRow.getCell(index + 1).numFmt = format;
    });
  }

  styleHeaderRow(sheet);
  sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return sheet;
};

export const describePeriod = ({ from, to }: IPeriod): string => {
  const label = (isoDate: string) => formatShortDate(isoDate, { withYear: true });
  if (from && to) return `${label(from)} – ${label(to)}`;
  if (from) return `From ${label(from)}`;
  if (to) return `Until ${label(to)}`;
  return "All time";
};

const addSummarySheet = (workbook: ExcelJS.Workbook, data: IExportData): void => {
  const { summary } = data;
  const rows: Array<[label: string, value: CellValue, format?: string]> = [
    ["Business", data.businessName],
    ["Period", describePeriod(data.period)],
    ["Revenue", taka(summary.revenueBdtPoisha), FORMAT.bdt],
    ["Cost of goods sold", taka(summary.cogsBdtPoisha), FORMAT.bdt],
    ["Gross profit", taka(summary.grossProfitBdtPoisha), FORMAT.bdt],
    ["Expenses", taka(summary.expensesBdtPoisha), FORMAT.bdt],
    ["Net profit", taka(summary.netProfitBdtPoisha), FORMAT.bdt],
    ["Sales", summary.salesCount, FORMAT.integer],
    ["Items sold", summary.itemsSold, FORMAT.integer],
    ["Sales missing a cost", summary.salesMissingCost, FORMAT.integer],
    ["Cash spent: goods", taka(summary.cashSpent.goodsBdtPoisha), FORMAT.bdt],
    ["Cash spent: shipping", taka(summary.cashSpent.shippingBdtPoisha), FORMAT.bdt],
    ["Cash spent: customs", taka(summary.cashSpent.customsBdtPoisha), FORMAT.bdt],
    ["Cash spent: expenses", taka(summary.cashSpent.expensesBdtPoisha), FORMAT.bdt],
    ["Cash spent: total", taka(summary.cashSpent.totalBdtPoisha), FORMAT.bdt],
    ["Customers owe you (now)", taka(summary.unpaidBdtPoisha), FORMAT.bdt],
    ["Unpaid orders (now)", summary.unpaidCount, FORMAT.integer],
    ["Orders to deliver (now)", summary.toDeliverCount, FORMAT.integer],
    ["Items in stock (now)", summary.itemsInStock, FORMAT.integer],
    ["Stock value (now)", taka(summary.stockValueBdtPoisha), FORMAT.bdt],
    ["Exchange rate for new entries (৳ per €1)", data.eurToBdt, FORMAT.rate],
  ];

  addTableSheet(
    workbook,
    "Summary",
    [
      { header: "Metric", width: 42, value: (row) => row[0] },
      { header: "Value", width: 26, format: (row) => row[2], value: (row) => row[1] },
    ],
    rows,
  );
};

/** Builds the workbook in memory. */
export const buildWorkbook = (data: IExportData): ExcelJS.Workbook => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Stock & Sales";
  workbook.created = new Date();

  addSummarySheet(workbook, data);

  addTableSheet(
    workbook,
    "Stock",
    [
      { header: "Product", width: 32, value: (p) => p.name },
      { header: "Category", width: 16, value: (p) => p.category },
      { header: "Barcode", width: 18, value: (p) => p.barcode },
      { header: "In stock", width: 10, format: FORMAT.integer, value: (p) => p.stats.inStock },
      { header: "Status", width: 10, value: (p) => p.stats.stockStatus.replace("_", " ") },
      {
        header: "Cost each",
        width: 14,
        format: FORMAT.bdt,
        value: (p) => taka(p.stats.avgCostBdtPoisha),
      },
      {
        header: "Sells for",
        width: 14,
        format: FORMAT.bdt,
        value: (p) => taka(p.sellPriceBdtPoisha),
      },
      {
        header: "Profit each",
        width: 14,
        format: FORMAT.bdt,
        value: (p) => taka(p.stats.marginBdtPoisha),
      },
      {
        header: "Stock value",
        width: 14,
        format: FORMAT.bdt,
        value: (p) => taka(p.stats.stockValueBdtPoisha),
      },
      { header: "Bought", width: 10, format: FORMAT.integer, value: (p) => p.stats.purchased },
      { header: "Sold", width: 10, format: FORMAT.integer, value: (p) => p.stats.sold },
      { header: "Returned", width: 10, format: FORMAT.integer, value: (p) => p.stats.returned },
      { header: "Adjusted", width: 10, format: FORMAT.integer, value: (p) => p.stats.adjusted },
      { header: "Archived", width: 10, value: (p) => (p.archivedAt ? "Yes" : "") },
    ],
    data.products,
  );

  addTableSheet(
    workbook,
    "Sales",
    [
      { header: "Date", width: 12, format: FORMAT.date, value: (s) => date(s.soldOn) },
      { header: "Product", width: 30, value: (s) => s.productName },
      { header: "Qty", width: 7, format: FORMAT.integer, value: (s) => s.quantity },
      {
        header: "Price each",
        width: 13,
        format: FORMAT.bdt,
        value: (s) => taka(s.unitPriceBdtPoisha),
      },
      { header: "Revenue", width: 13, format: FORMAT.bdt, value: (s) => taka(s.revenueBdtPoisha) },
      { header: "Cost", width: 13, format: FORMAT.bdt, value: (s) => taka(s.cogsBdtPoisha) },
      { header: "Profit", width: 13, format: FORMAT.bdt, value: (s) => taka(s.profitBdtPoisha) },
      { header: "Customer", width: 22, value: (s) => s.customerName },
      { header: "Phone", width: 16, value: (s) => s.customerPhone },
      { header: "Payment", width: 10, value: (s) => PAYMENT_STATUS_LABELS[s.paymentStatus] },
      {
        header: "Paid via",
        width: 10,
        value: (s) => (s.paymentMethod ? PAYMENT_METHOD_LABELS[s.paymentMethod] : null),
      },
      { header: "Delivery", width: 11, value: (s) => DELIVERY_STATUS_LABELS[s.deliveryStatus] },
      { header: "Notes", width: 30, value: (s) => s.notes },
    ],
    data.sales,
  );

  addTableSheet(
    workbook,
    "Purchases",
    [
      { header: "Date", width: 12, format: FORMAT.date, value: (p) => date(p.purchasedOn) },
      { header: "Product", width: 30, value: (p) => p.productName },
      { header: "Qty", width: 7, format: FORMAT.integer, value: (p) => p.quantity },
      {
        header: "Price each",
        width: 12,
        format: FORMAT.eur,
        value: (p) => euros(p.unitPriceEurCents),
      },
      { header: "Total", width: 12, format: FORMAT.eur, value: (p) => euros(p.totalEurCents) },
      { header: "Rate (৳/€)", width: 11, format: FORMAT.rate, value: (p) => p.eurToBdt },
      { header: "Shipment", width: 10, value: (p) => p.shipmentCode },
      {
        header: "Landed cost each",
        width: 16,
        format: FORMAT.bdt,
        value: (p) => taka(p.landedUnitCostBdtPoisha),
      },
      {
        header: "Landed total",
        width: 14,
        format: FORMAT.bdt,
        value: (p) => taka(p.landedTotalBdtPoisha),
      },
      { header: "Shop", width: 18, value: (p) => p.shop },
      { header: "Notes", width: 30, value: (p) => p.notes },
    ],
    data.purchases,
  );

  addTableSheet(
    workbook,
    "Shipments",
    [
      { header: "Code", width: 8, value: (s) => s.code },
      { header: "Sent", width: 12, format: FORMAT.date, value: (s) => date(s.sentOn) },
      { header: "Method", width: 10, value: (s) => SHIPMENT_METHOD_LABELS[s.method] },
      { header: "Status", width: 11, value: (s) => SHIPMENT_STATUS_LABELS[s.status] },
      {
        header: "Shipping",
        width: 12,
        format: FORMAT.eur,
        value: (s) => euros(s.shippingEurCents),
      },
      { header: "Customs", width: 12, format: FORMAT.bdt, value: (s) => taka(s.customsBdtPoisha) },
      { header: "Rate (৳/€)", width: 11, format: FORMAT.rate, value: (s) => s.eurToBdt },
      {
        header: "Goods value",
        width: 13,
        format: FORMAT.eur,
        value: (s) => euros(s.goodsEurCents),
      },
      { header: "Shipping %", width: 11, format: FORMAT.percent, value: (s) => s.shippingPercent },
      {
        header: "Customs per €100",
        width: 16,
        format: FORMAT.bdt,
        value: (s) => taka(s.customsPer100EurBdtPoisha),
      },
      { header: "Items", width: 8, format: FORMAT.integer, value: (s) => s.itemCount },
      { header: "Notes", width: 30, value: (s) => s.notes },
    ],
    data.shipments,
  );

  addTableSheet(
    workbook,
    "Expenses",
    [
      { header: "Date", width: 12, format: FORMAT.date, value: (e) => date(e.spentOn) },
      { header: "Type", width: 16, value: (e) => EXPENSE_TYPE_LABELS[e.type] },
      {
        header: "Amount",
        width: 13,
        format: (e) => (e.currency === "EUR" ? FORMAT.eur : FORMAT.bdt),
        value: (e) => e.amountMinor / 100,
      },
      { header: "Currency", width: 9, value: (e) => e.currency },
      { header: "Rate (৳/€)", width: 11, format: FORMAT.rate, value: (e) => e.eurToBdt },
      {
        header: "Amount in ৳",
        width: 13,
        format: FORMAT.bdt,
        value: (e) => taka(e.amountBdtPoisha),
      },
      { header: "Notes", width: 30, value: (e) => e.notes },
    ],
    data.expenses,
  );

  return workbook;
};
