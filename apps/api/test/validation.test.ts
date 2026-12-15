import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, errorOf, type IApiClient, signIn } from "./helpers.js";

describe("validation", () => {
  let api: IApiClient;
  let cookie: string;

  beforeAll(async () => {
    ({ api, cookie } = await signIn());
  });

  it("returns 400 with a message per field", async () => {
    const res = await api.post("/api/sales", {
      productId: "not-a-uuid",
      quantity: 0,
      unitPriceBdt: -5,
      paymentStatus: "MAYBE",
    });

    expect(res.status).toBe(400);
    const error = errorOf(res);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.fields).toMatchObject({
      productId: "Invalid id",
      quantity: "At least 1",
      unitPriceBdt: "Can't be negative",
    });
    expect(error.fields).toHaveProperty("paymentStatus");
  });

  it("rejects unknown keys", async () => {
    const res = await api.post("/api/products", { name: "Nutella", price: 3 });
    expect(res.status).toBe(400);
    expect(errorOf(res).fields).toEqual({ price: "Unknown field" });
  });

  it("validates nested inline products", async () => {
    const res = await api.post("/api/purchases", { newProduct: { name: "" }, quantity: 1 });
    expect(res.status).toBe(400);
    expect(errorOf(res).fields).toHaveProperty(["newProduct.name"], "Enter a name");
  });

  it("validates query strings and route params", async () => {
    const query = await api.get("/api/sales?limit=0&filter=nope");
    expect(query.status).toBe(400);
    expect(Object.keys(errorOf(query).fields ?? {})).toEqual(
      expect.arrayContaining(["query.limit", "query.filter"]),
    );

    const params = await api.get("/api/sales/123");
    expect(params.status).toBe(400);
    expect(errorOf(params).fields).toHaveProperty(["params.id"], "Invalid id");
  });

  it("requires exactly one of productId and newProduct", async () => {
    const res = await api.post("/api/purchases", { quantity: 1 });
    expect(res.status).toBe(400);
    expect(errorOf(res).fields).toHaveProperty("productId", "Pick a product or add a new one");
  });

  it("refuses money with more than 2 decimals and dates in the wrong format", async () => {
    const res = await api.post("/api/expenses", {
      type: "OTHER",
      amount: 1.005,
      spentOn: "14/12/2026",
    });
    expect(res.status).toBe(400);
    expect(Object.keys(errorOf(res).fields ?? {})).toEqual(["amount", "spentOn"]);
  });

  it("rejects malformed JSON", async () => {
    const res = await request(app)
      .post("/api/products")
      .set("Cookie", cookie)
      .set("Content-Type", "application/json")
      .send("{oops");
    expect(res.status).toBe(400);
    expect(errorOf(res).code).toBe("INVALID_JSON");
  });

  it("returns 404 in the error shape for unknown routes", async () => {
    const res = await api.get("/api/nothing-here");
    expect(res.status).toBe(404);
    expect(errorOf(res).code).toBe("NOT_FOUND");
  });
});
