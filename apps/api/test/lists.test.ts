import type { ICursorMeta, IExpenseView, IProductView, ISaleView } from "@stock-sales/shared";
import { beforeAll, describe, expect, it } from "vitest";
import { dataOf, errorOf, type IApiClient, metaOf, signIn } from "./helpers.js";

describe("lists", () => {
  let api: IApiClient;

  beforeAll(async () => {
    ({ api } = await signIn());
  });

  it("pages through expenses with a cursor, newest first", async () => {
    for (const day of ["01", "02", "03", "04", "05"]) {
      await api.post("/api/expenses", { type: "PACKAGING", amount: 10, spentOn: `2026-11-${day}` });
    }

    const dates: string[] = [];
    let cursor: string | null | undefined;
    let pages = 0;
    do {
      const res = await api.get(`/api/expenses?limit=2${cursor ? `&cursor=${cursor}` : ""}`);
      dates.push(...dataOf<IExpenseView[]>(res).map((expense) => expense.spentOn));
      cursor = metaOf<ICursorMeta>(res)?.nextCursor;
      pages += 1;
    } while (cursor && pages < 10);

    expect(pages).toBe(3);
    expect(dates).toEqual(["2026-11-05", "2026-11-04", "2026-11-03", "2026-11-02", "2026-11-01"]);

    const range = await api.get("/api/expenses?from=2026-11-02&to=2026-11-03");
    expect(dataOf<IExpenseView[]>(range).map((expense) => expense.spentOn)).toEqual([
      "2026-11-03",
      "2026-11-02",
    ]);
  });

  it("rejects a range that ends before it starts", async () => {
    const res = await api.get("/api/sales?from=2026-12-10&to=2026-12-01");
    expect(res.status).toBe(400);
    expect(errorOf(res).fields).toEqual({ "query.to": "`from` must be on or before `to`" });
  });

  it("filters sales by payment and delivery, and searches them", async () => {
    const productId = dataOf<IProductView>(
      await api.post("/api/products", { name: "Nike Air Max" }),
    ).id;
    const sell = async (customerName: string, statuses: object, customerPhone?: string) =>
      dataOf<ISaleView>(
        await api.post("/api/sales", {
          productId,
          quantity: 1,
          unitPriceBdt: 22_000,
          customerName,
          customerPhone,
          ...statuses,
        }),
      ).id;

    const waiting = await sell("Rahim Uddin", {}, "+880 1712-345678");
    const paidNotSent = await sell("Karim", { paymentStatus: "PAID" });
    const sentNotPaid = await sell("Salma", { deliveryStatus: "DELIVERED" });
    const returned = await sell("Nadia", { deliveryStatus: "RETURNED" });

    const ids = async (query: string) =>
      dataOf<ISaleView[]>(await api.get(`/api/sales?${query}`)).map((sale) => sale.id);

    expect(new Set(await ids("filter=unpaid"))).toEqual(new Set([waiting, sentNotPaid]));
    expect(new Set(await ids("filter=to_deliver"))).toEqual(new Set([waiting, paidNotSent]));
    expect(await ids("q=rahim")).toEqual([waiting]);
    expect(await ids("q=1712")).toEqual([waiting]);
    expect(new Set(await ids("q=air max"))).toEqual(
      new Set([waiting, paidNotSent, sentNotPaid, returned]),
    );
    expect(await ids(`productId=${productId}&limit=1`)).toHaveLength(1);
  });
});
