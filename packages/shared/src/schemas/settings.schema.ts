import { z } from "zod";
import { hasSomeField, NOTHING_TO_UPDATE, rateSchema } from "./common.schema.js";

export const businessNameSchema = z
  .string({ error: "Enter a name" })
  .trim()
  .min(1, "Enter a name")
  .max(100, "Keep it under 100 characters");

export const lowStockThresholdSchema = z
  .int({ error: "Enter a whole number" })
  .min(0, "Can't be negative")
  .max(1_000, "That's too high");

export const updateSettingsSchema = z
  .strictObject({
    name: businessNameSchema.optional(),
    eurToBdt: rateSchema.optional(),
    lowStockThreshold: lowStockThresholdSchema.optional(),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export type IUpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type IUpdateSettingsFormValues = z.input<typeof updateSettingsSchema>;
