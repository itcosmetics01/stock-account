import type { IPurchaseView } from "@stock-sales/shared";
import ExcelJS from "exceljs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { XLSX_CONTENT_TYPE } from "../src/modules/export/export.service.js";
import { app, dataOf, signIn } from "./helpers.js";

describe("export", () => {
  it("downloads a valid xlsx workbook", async () => {
    const { api, cookie } = await signIn();
    const purchase = dataOf<IPurchaseView>(
      await api.post("/api/purchases", {
        newProduct: { name: "Nutella 750 g", sellPriceBdt: 1_500 },
        quantity: 12,
        unitPriceEur: 6.5,
        purchasedOn: "2026-12-01",
      }),
    );
    await api.post("/api/sales", {
      productId: purchase.productId,
      quantity: 4,
      unitPriceBdt: 1_500,
      customerName: "Rahim",
      soldOn: "2026-12-05",
    });
    await api.post("/api/expenses", { type: "PACKAGING", amount: 300, spentOn: "2026-12-06" });

    const res = await request(app)
      .get("/api/export.xlsx?preset=all_time")
      .set("Cookie", cookie)
      .responseType("blob");

    expect(res.status).toBe(200);
    expect(res.get("Content-Type")).toBe(XLSX_CONTENT_TYPE);
    expect(res.get("Content-Disposition")).toMatch(
      /^attachment; filename="stock-sales-all-time-\d{4}-\d{2}-\d{2}\.xlsx"$/,
    );
    expect(Buffer.isBuffer(res.body)).toBe(true);

    // ExcelJS types its input as an ArrayBuffer, so hand it exactly the response's bytes.
    const body = res.body as Buffer;
    const bytes = body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes as ArrayBuffer);
    expect(workbook.worksheets.map((sheet) => sheet.name)).toEqual([
      "Summary",
      "Stock",
      "Sales",
      "Purchases",
      "Shipments",
      "Expenses",
    ]);

    const summary = workbook.getWorksheet("Summary");
    const netProfitRow = summary?.getColumn(1).values.findIndex((value) => value === "Net profit");
    expect(summary?.getCell(`B${netProfitRow}`).value).toBe(2_008); // 6,000 − 4 × 923 − 300

    const stock = workbook.getWorksheet("Stock");
    expect(stock?.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
    expect(stock?.getCell("A1").value).toBe("Product");
    expect(stock?.getCell("A2").value).toBe("Nutella 750 g");
    expect(stock?.getCell("D2").value).toBe(8);

    const sales = workbook.getWorksheet("Sales");
    expect(sales?.getCell("B2").value).toBe("Nutella 750 g");
    expect(sales?.getCell("E2").value).toBe(6_000);
    expect(sales?.getCell("E2").numFmt).toContain("৳");
  });

  it("refuses an invalid period", async () => {
    const { api } = await signIn();
    const res = await api.get("/api/export.xlsx?preset=forever");
    expect(res.status).toBe(400);
  });
});
