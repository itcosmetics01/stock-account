import { z } from "zod";
import { SHIPMENT_METHODS, SHIPMENT_STATUSES } from "../enums.js";
import {
  bdtAmountSchema,
  DATE_RANGE_ERROR,
  dateRangeShape,
  eurAmountSchema,
  hasSomeField,
  isoDateSchema,
  isValidDateRange,
  NOTHING_TO_UPDATE,
  optionalTextSchema,
  rateSchema,
  searchSchema,
} from "./common.schema.js";

/** "S1", "S2"... are generated when the code is left out. */
export const shipmentCodeSchema = z
  .string({ error: "Enter a code" })
  .trim()
  .min(1, "Enter a code")
  .max(20, "Keep it under 20 characters")
  .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and dashes")
  .transform((value) => value.toUpperCase());

export const createShipmentSchema = z.strictObject({
  code: shipmentCodeSchema.optional(),
  /** Defaults to today (Europe/Rome). */
  sentOn: isoDateSchema.optional(),
  method: z.enum(SHIPMENT_METHODS).default("COURIER"),
  status: z.enum(SHIPMENT_STATUSES).default("PREPARING"),
  shippingEur: eurAmountSchema.default(0),
  customsBdt: bdtAmountSchema.default(0),
  /** Defaults to the business's current rate. */
  eurToBdt: rateSchema.optional(),
  notes: optionalTextSchema(1_000),
});

export const updateShipmentSchema = z
  .strictObject({
    code: shipmentCodeSchema.optional(),
    sentOn: isoDateSchema.optional(),
    method: z.enum(SHIPMENT_METHODS).optional(),
    status: z.enum(SHIPMENT_STATUSES).optional(),
    shippingEur: eurAmountSchema.optional(),
    customsBdt: bdtAmountSchema.optional(),
    eurToBdt: rateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export const shipmentListQuerySchema = z
  .strictObject({
    q: searchSchema,
    status: z.enum(SHIPMENT_STATUSES).optional(),
    ...dateRangeShape,
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type ICreateShipmentInput = z.infer<typeof createShipmentSchema>;
export type ICreateShipmentFormValues = z.input<typeof createShipmentSchema>;
export type IUpdateShipmentInput = z.infer<typeof updateShipmentSchema>;
export type IUpdateShipmentFormValues = z.input<typeof updateShipmentSchema>;
export type IShipmentListQuery = z.infer<typeof shipmentListQuerySchema>;
