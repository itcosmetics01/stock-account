import type { IProductView } from "@stock-sales/shared";
import { describe, expect, it } from "vitest";
import {
  findProductClash,
  matchesProductSearch,
  normalizeSearchText,
  searchProducts,
} from "./productSearch";

const makeProduct = (
  overrides: Partial<IProductView> & { id: string; name: string },
): IProductView => ({
  barcode: null,
  category: null,
  sellPriceBdtPoisha: null,
  notes: null,
  archivedAt: null,
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
  stats: {
    purchased: 10,
    sold: 0,
    returned: 0,
    adjusted: 0,
    inStock: 10,
    unpricedQuantity: 0,
    avgCostBdtPoisha: null,
    stockValueBdtPoisha: null,
    marginBdtPoisha: null,
    stockStatus: "in_stock",
  },
  ...overrides,
});

const coffee = makeProduct({
  id: "1",
  name: "Caffè Borbone Blu",
  barcode: "8051234567890",
  category: "Coffee",
});
const cream = makeProduct({
  id: "2",
  name: "Nivea Cream",
  category: "Cosmetics",
  stats: { ...coffee.stats, inStock: 2, stockStatus: "low" },
});
const pasta = makeProduct({
  id: "3",
  name: "Pasta 8051234567890 edition",
  stats: { ...coffee.stats, inStock: 0, stockStatus: "out" },
});
const archived = makeProduct({
  id: "4",
  name: "Old coffee",
  category: "Coffee",
  archivedAt: "2026-12-10T10:00:00.000Z",
});
const products = [coffee, cream, pasta, archived];

describe("normalizeSearchText", () => {
  it("lowercases, strips accents and squeezes spaces", () => {
    expect(normalizeSearchText("  Caffè   BORBONE ")).toBe("caffe borbone");
  });
});

describe("matchesProductSearch", () => {
  it("matches every word, in any order, across name, barcode and category", () => {
    expect(matchesProductSearch(coffee, "borbone caffe")).toBe(true);
    expect(matchesProductSearch(coffee, "coffee blu")).toBe(true);
    expect(matchesProductSearch(coffee, "805123")).toBe(true);
    expect(matchesProductSearch(coffee, "borbone tea")).toBe(false);
  });

  it("matches everything for an empty search", () => {
    expect(matchesProductSearch(coffee, "   ")).toBe(true);
  });
});

describe("searchProducts", () => {
  it("leaves archived products out unless asked", () => {
    expect(searchProducts(products, { query: "coffee" }).map((p) => p.id)).toEqual(["1"]);
    expect(
      searchProducts(products, { query: "coffee", includeArchived: true }).map((p) => p.id),
    ).toEqual(["1", "4"]);
  });

  it("keeps only low and out products with lowOrOutOnly", () => {
    expect(searchProducts(products, { lowOrOutOnly: true }).map((p) => p.id)).toEqual(["2", "3"]);
  });

  it("puts the product whose barcode is exactly the query first", () => {
    const reordered = [pasta, coffee];
    expect(searchProducts(reordered, { query: "8051234567890" }).map((p) => p.id)).toEqual([
      "1",
      "3",
    ]);
  });
});

describe("findProductClash", () => {
  it("flags a name that exists, ignoring case and surrounding spaces", () => {
    expect(findProductClash(products, { name: "  nivea CREAM " })).toEqual({
      field: "name",
      message: 'You already have a product called "Nivea Cream"',
    });
  });

  it("counts archived products, as the API does", () => {
    expect(findProductClash(products, { name: "Old Coffee" })?.field).toBe("name");
  });

  it("flags a barcode another product has", () => {
    expect(findProductClash(products, { name: "New thing", barcode: " 8051234567890 " })).toEqual({
      field: "barcode",
      message: '"Caffè Borbone Blu" already has this barcode',
    });
  });

  it("ignores the product being edited", () => {
    expect(
      findProductClash(products, { name: "Nivea cream", barcode: null }, cream.id),
    ).toBeUndefined();
    expect(findProductClash(products, { name: "Caffè", barcode: coffee.barcode }, coffee.id)).toBe(
      undefined,
    );
  });

  it("allows a new name with no barcode or a new one", () => {
    expect(findProductClash(products, { name: "Caffè Borbone Rosso" })).toBeUndefined();
    expect(findProductClash(products, { name: "Rosso", barcode: "" })).toBeUndefined();
    expect(findProductClash(products, { name: "Rosso", barcode: null })).toBeUndefined();
    expect(findProductClash(products, { name: "Rosso", barcode: "123" })).toBeUndefined();
  });
});
