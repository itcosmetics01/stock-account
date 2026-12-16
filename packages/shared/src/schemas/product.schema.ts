import { z } from "zod";
import {
  bdtAmountSchema,
  hasSomeField,
  NOTHING_TO_UPDATE,
  optionalTextSchema,
  searchSchema,
} from "./common.schema.js";

export const productNameSchema = z
  .string({ error: "Enter a name" })
  .trim()
  .min(1, "Enter a name")
  .max(120, "Keep it under 120 characters");

/** Printable characters only: barcodes come from scanners, photos or typing. */
export const barcodeSchema = z
  .string({ error: "Enter a barcode" })
  .trim()
  .min(1, "Enter a barcode")
  .max(128, "That barcode is too long")
  .regex(/^[^\p{Cc}]+$/u, "That barcode has characters we can't store");

const optionalBarcodeSchema = z
  .string()
  .trim()
  .max(128, "That barcode is too long")
  .regex(/^[^\p{Cc}]*$/u, "That barcode has characters we can't store")
  .nullish()
  .transform((value) => (value === "" ? null : value));

/** The inline "New product" fields of the Add stock and Sell forms. */
export const newProductSchema = z.strictObject({
  name: productNameSchema,
  barcode: optionalBarcodeSchema,
  category: optionalTextSchema(60),
  sellPriceBdt: bdtAmountSchema.nullish(),
});

export const createProductSchema = newProductSchema.extend({
  notes: optionalTextSchema(1_000),
});

export const updateProductSchema = z
  .strictObject({
    name: productNameSchema.optional(),
    barcode: optionalBarcodeSchema,
    category: optionalTextSchema(60),
    sellPriceBdt: bdtAmountSchema.nullish(),
    notes: optionalTextSchema(1_000),
    /** true archives the product (hides it from lists), false brings it back. */
    archived: z.boolean().optional(),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export const PRODUCT_FILTERS = ["all", "low", "out", "low_or_out"] as const;
export type IProductFilter = (typeof PRODUCT_FILTERS)[number];

export const productListQuerySchema = z.strictObject({
  q: searchSchema,
  filter: z.enum(PRODUCT_FILTERS).default("all"),
  includeArchived: z.stringbool().default(false),
});

export type INewProductInput = z.infer<typeof newProductSchema>;
export type ICreateProductInput = z.infer<typeof createProductSchema>;
export type ICreateProductFormValues = z.input<typeof createProductSchema>;
export type IUpdateProductInput = z.infer<typeof updateProductSchema>;
export type IUpdateProductFormValues = z.input<typeof updateProductSchema>;
export type IProductListQuery = z.infer<typeof productListQuerySchema>;
