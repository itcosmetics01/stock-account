/**
 * Searching and filtering the product list in the browser. The Stock screen, the product picker
 * and the scanner all use the one cached list from `useProducts()`.
 */
import type { IProductView } from "@stock-sales/shared";

/** "Caffè  Borbone" → "caffe borbone": lower case, accents and extra spaces removed. */
export const normalizeSearchText = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Every word of the query must appear in the name, barcode or category, in any order. */
export const matchesProductSearch = (product: IProductView, query: string): boolean => {
  const words = normalizeSearchText(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const searchable = normalizeSearchText(
    [product.name, product.barcode ?? "", product.category ?? ""].join(" "),
  );
  return words.every((word) => searchable.includes(word));
};

export interface IProductSearchOptions {
  query?: string;
  /** "Low or out" on the Stock screen. */
  lowOrOutOnly?: boolean;
  includeArchived?: boolean;
}

/**
 * The products matching a search, in the list's order (by name), except that a product whose
 * barcode is exactly the query comes first: typing or scanning a barcode finds it at once.
 */
export const searchProducts = (
  products: readonly IProductView[],
  { query = "", lowOrOutOnly = false, includeArchived = false }: IProductSearchOptions = {},
): IProductView[] => {
  const trimmedQuery = query.trim();
  const matches = products.filter(
    (product) =>
      (includeArchived || product.archivedAt === null) &&
      (!lowOrOutOnly || product.stats.stockStatus !== "in_stock") &&
      matchesProductSearch(product, trimmedQuery),
  );
  const exactBarcode = matches.find(
    (product) => trimmedQuery !== "" && product.barcode === trimmedQuery,
  );
  return exactBarcode
    ? [exactBarcode, ...matches.filter((product) => product !== exactBarcode)]
    : matches;
};

export interface IProductClash {
  field: "name" | "barcode";
  message: string;
}

/**
 * Whether a product's name or barcode is taken by another product, by the API's rules: names are
 * unique ignoring case, barcodes exactly, archived products included. Forms check this before
 * saving, so the message lands on the field and nothing else (such as a new shipment) gets created
 * first. `exceptId` is the product being edited.
 */
export const findProductClash = (
  products: readonly IProductView[],
  { name, barcode }: { name: string; barcode?: string | null | undefined },
  exceptId?: string,
): IProductClash | undefined => {
  const others = products.filter((product) => product.id !== exceptId);
  const nameKey = name.trim().toLowerCase();
  const sameName = others.find((product) => product.name.toLowerCase() === nameKey);
  if (sameName) {
    return { field: "name", message: `You already have a product called "${sameName.name}"` };
  }
  const trimmedBarcode = barcode?.trim();
  const sameBarcode = trimmedBarcode
    ? others.find((product) => product.barcode === trimmedBarcode)
    : undefined;
  if (sameBarcode) {
    return { field: "barcode", message: `"${sameBarcode.name}" already has this barcode` };
  }
  return undefined;
};
