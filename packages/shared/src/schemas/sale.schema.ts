import { z } from "zod";
import { DELIVERY_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "../enums.js";
import {
  bdtAmountSchema,
  DATE_RANGE_ERROR,
  dateRangeShape,
  hasSomeField,
  idSchema,
  isoDateSchema,
  isValidDateRange,
  limitSchema,
  NOTHING_TO_UPDATE,
  optionalTextSchema,
  quantitySchema,
  searchSchema,
} from "./common.schema.js";
import { newProductSchema } from "./product.schema.js";
import { hasOneProduct, ONE_PRODUCT_ERROR } from "./purchase.schema.js";

/** Digits, spaces and dashes, optionally starting with +. Example: +880 1712-345678. */
const phoneSchema = z
  .string()
  .trim()
  .max(20, "That phone number is too long")
  .regex(/^(\+?[0-9][0-9 -]{4,18})?$/, "Enter a valid phone number")
  .nullish()
  .transform((value) => (value === "" ? null : value));

export const createSaleSchema = z
  .strictObject({
    productId: idSchema.optional(),
    /** Creates the product and the sale in one go. */
    newProduct: newProductSchema.optional(),
    quantity: quantitySchema,
    unitPriceBdt: bdtAmountSchema,
    customerName: optionalTextSchema(100),
    customerPhone: phoneSchema,
    paymentStatus: z.enum(PAYMENT_STATUSES).default("PENDING"),
    paymentMethod: z.enum(PAYMENT_METHODS).nullish(),
    deliveryStatus: z.enum(DELIVERY_STATUSES).default("PENDING"),
    /** Defaults to today (Europe/Rome). */
    soldOn: isoDateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasOneProduct, ONE_PRODUCT_ERROR);

export const updateSaleSchema = z
  .strictObject({
    productId: idSchema.optional(),
    quantity: quantitySchema.optional(),
    unitPriceBdt: bdtAmountSchema.optional(),
    customerName: optionalTextSchema(100),
    customerPhone: phoneSchema,
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).nullish(),
    deliveryStatus: z.enum(DELIVERY_STATUSES).optional(),
    soldOn: isoDateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

/** The quick Paid / Delivered / Returned buttons. */
export const updateSaleStatusSchema = z
  .strictObject({
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).nullish(),
    deliveryStatus: z.enum(DELIVERY_STATUSES).optional(),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export const SALE_FILTERS = ["all", "unpaid", "to_deliver"] as const;
export type ISaleFilter = (typeof SALE_FILTERS)[number];

export const saleListQuerySchema = z
  .strictObject({
    q: searchSchema,
    filter: z.enum(SALE_FILTERS).default("all"),
    productId: idSchema.optional(),
    ...dateRangeShape,
    limit: limitSchema,
    cursor: idSchema.optional(),
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type ICreateSaleInput = z.infer<typeof createSaleSchema>;
export type ICreateSaleFormValues = z.input<typeof createSaleSchema>;
export type IUpdateSaleInput = z.infer<typeof updateSaleSchema>;
export type IUpdateSaleFormValues = z.input<typeof updateSaleSchema>;
export type IUpdateSaleStatusInput = z.infer<typeof updateSaleStatusSchema>;
export type ISaleListQuery = z.infer<typeof saleListQuerySchema>;
