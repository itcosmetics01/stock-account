import { z } from "zod";
import { ROLES } from "../enums.js";
import { emailSchema, passwordSchema } from "./auth.schema.js";
import { hasSomeField, NOTHING_TO_UPDATE } from "./common.schema.js";

export const personNameSchema = z
  .string({ error: "Enter a name" })
  .trim()
  .min(1, "Enter a name")
  .max(100, "Keep it under 100 characters");

export const createUserSchema = z.strictObject({
  name: personNameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(ROLES).default("STAFF"),
});

export const updateUserSchema = z
  .strictObject({
    name: personNameSchema.optional(),
    role: z.enum(ROLES).optional(),
    password: passwordSchema.optional(),
  })
  .refine(hasSomeField, NOTHING_TO_UPDATE);

export type ICreateUserInput = z.infer<typeof createUserSchema>;
export type ICreateUserFormValues = z.input<typeof createUserSchema>;
export type IUpdateUserInput = z.infer<typeof updateUserSchema>;
export type IUpdateUserFormValues = z.input<typeof updateUserSchema>;
