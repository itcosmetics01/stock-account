import { z } from "zod";
import {
  DATE_RANGE_ERROR,
  dateRangeShape,
  eurAmountSchema,
  hasSomeField,
  idSchema,
  isoDateSchema,
  isValidDateRange,
  limitSchema,
  NOTHING_TO_UPDATE,
  optionalTextSchema,
  quantitySchema,
  rateSchema,
  searchSchema,
} from "./common.schema.js";
import { newProductSchema } from "./product.schema.js";

/** Exactly one of `productId` and `newProduct` must be sent. */
export const hasOneProduct = (value: { productId?: string | undefined; newProduct?: unknown }) =>
  (value.productId === undefined) !== (value.newProduct === undefined);

export const ONE_PRODUCT_ERROR = {
  error: "Pick a product or add a new one",
  path: ["productId"],
};

export const createPurchaseSchema = z
  .strictObject({
    productId: idSchema.optional(),
    /** Creates the product and the purchase in one go. */
    newProduct: newProductSchema.optional(),
    shipmentId: idSchema.nullish(),
    quantity: quantitySchema,
    /** Leave empty when the price isn't known yet: the cost then shows as unknown. */
    unitPriceEur: eurAmountSchema.nullish(),
    /** Defaults to the business's current rate. */
    eurToBdt: rateSchema.optional(),
    shop: optionalTextSchema(100),
    /** Defaults to today (Europe/Rome). */
    purchasedOn: isoDateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasOneProduct, ONE_PRODUCT_ERROR);

export const updatePurchaseSchema = z
  .strictObject({
    productId: idSchema.optional(),
    shipmentId: idSchema.nullish(),
    quantity: quantitySchema.optional(),
    unitPriceEur: eurAmountSchema.nullish(),
    eurToBdt: rateSchema.optional(),
    shop: optionalTextSchema(100),
    purchasedOn: isoDateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export const purchaseListQuerySchema = z
  .strictObject({
    q: searchSchema,
    productId: idSchema.optional(),
    shipmentId: idSchema.optional(),
    ...dateRangeShape,
    limit: limitSchema,
    cursor: idSchema.optional(),
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type ICreatePurchaseInput = z.infer<typeof createPurchaseSchema>;
export type ICreatePurchaseFormValues = z.input<typeof createPurchaseSchema>;
export type IUpdatePurchaseInput = z.infer<typeof updatePurchaseSchema>;
export type IUpdatePurchaseFormValues = z.input<typeof updatePurchaseSchema>;
export type IPurchaseListQuery = z.infer<typeof purchaseListQuerySchema>;
