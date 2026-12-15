import { z } from "zod";
import {
  DATE_RANGE_ERROR,
  dateRangeShape,
  idSchema,
  isoDateSchema,
  isValidDateRange,
  limitSchema,
} from "./common.schema.js";

export const countedSchema = z
  .int({ error: "Enter a whole number" })
  .min(0, "Can't be negative")
  .max(100_000, "That's too many");

/** "Count stock": the server stores `counted − in stock` as an adjustment. */
export const stockCountSchema = z.strictObject({
  productId: idSchema,
  counted: countedSchema,
  /** Defaults to today (Europe/Rome). */
  adjustedOn: isoDateSchema.optional(),
});

/** Stocktake mode: apply several counts in one request. */
export const stockCountBatchSchema = z.strictObject({
  items: z
    .array(z.strictObject({ productId: idSchema, counted: countedSchema }))
    .min(1, "Count at least one product")
    .max(500, "Apply at most 500 counts at once")
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      "Each product can only appear once",
    ),
  adjustedOn: isoDateSchema.optional(),
});

/** A manual correction: damaged, gift, lost... */
export const createAdjustmentSchema = z.strictObject({
  productId: idSchema,
  delta: z
    .int({ error: "Enter a whole number" })
    .min(-100_000, "That's too many")
    .max(100_000, "That's too many")
    .refine((delta) => delta !== 0, "Can't be 0"),
  reason: z
    .string({ error: "Enter a reason" })
    .trim()
    .min(1, "Enter a reason")
    .max(80, "Keep it under 80 characters"),
  adjustedOn: isoDateSchema.optional(),
});

export const adjustmentListQuerySchema = z
  .strictObject({
    productId: idSchema.optional(),
    ...dateRangeShape,
    limit: limitSchema,
    cursor: idSchema.optional(),
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type IStockCountInput = z.infer<typeof stockCountSchema>;
export type IStockCountBatchInput = z.infer<typeof stockCountBatchSchema>;
export type ICreateAdjustmentInput = z.infer<typeof createAdjustmentSchema>;
export type IAdjustmentListQuery = z.infer<typeof adjustmentListQuerySchema>;
