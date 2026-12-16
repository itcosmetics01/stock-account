import { z } from "zod";
import { CURRENCIES, EXPENSE_TYPES } from "../enums.js";
import {
  DATE_RANGE_ERROR,
  dateRangeShape,
  hasSomeField,
  idSchema,
  isoDateSchema,
  isValidDateRange,
  limitSchema,
  NOTHING_TO_UPDATE,
  optionalTextSchema,
  rateSchema,
  searchSchema,
} from "./common.schema.js";

const expenseAmountSchema = z
  .number({ error: "Enter an amount" })
  .positive("Must be more than 0")
  .max(10_000_000, "That amount is too large")
  .multipleOf(0.01, "Use at most 2 decimals");

export const createExpenseSchema = z.strictObject({
  type: z.enum(EXPENSE_TYPES),
  /** In the expense's currency (euros or taka). */
  amount: expenseAmountSchema,
  currency: z.enum(CURRENCIES).default("BDT"),
  /** Used for EUR expenses. Defaults to the business's current rate. */
  eurToBdt: rateSchema.optional(),
  /** Defaults to today (Europe/Rome). */
  spentOn: isoDateSchema.optional(),
  notes: optionalTextSchema(1_000),
});

export const updateExpenseSchema = z
  .strictObject({
    type: z.enum(EXPENSE_TYPES).optional(),
    amount: expenseAmountSchema.optional(),
    currency: z.enum(CURRENCIES).optional(),
    eurToBdt: rateSchema.optional(),
    spentOn: isoDateSchema.optional(),
    notes: optionalTextSchema(1_000),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export const expenseListQuerySchema = z
  .strictObject({
    q: searchSchema,
    type: z.enum(EXPENSE_TYPES).optional(),
    ...dateRangeShape,
    limit: limitSchema,
    cursor: idSchema.optional(),
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type ICreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ICreateExpenseFormValues = z.input<typeof createExpenseSchema>;
export type IUpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type IUpdateExpenseFormValues = z.input<typeof updateExpenseSchema>;
export type IExpenseListQuery = z.infer<typeof expenseListQuerySchema>;
