import { idSchema } from "@stock-sales/shared";
import { z } from "zod";

/** `/:id` route params. */
export const idParamsSchema = z.strictObject({ id: idSchema });
