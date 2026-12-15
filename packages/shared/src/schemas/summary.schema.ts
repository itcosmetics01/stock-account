import { z } from "zod";
import { PERIOD_PRESETS } from "../dates.js";
import { DATE_RANGE_ERROR, dateRangeShape, isValidDateRange } from "./common.schema.js";

/**
 * A period: either `from`/`to` (inclusive, either side may be left open) or a `preset`.
 * With neither, the period is "this month".
 */
export const periodQuerySchema = z
  .strictObject({
    preset: z.enum(PERIOD_PRESETS).optional(),
    ...dateRangeShape,
  })
  .refine(isValidDateRange, DATE_RANGE_ERROR);

export type IPeriodQuery = z.infer<typeof periodQuerySchema>;
