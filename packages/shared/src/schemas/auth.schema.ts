import { z } from "zod";

export const emailSchema = z
  .string({ error: "Enter your email" })
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email").max(254, "That email is too long"));

/** bcrypt only uses the first 72 bytes of a password, so longer ones are refused. */
export const passwordSchema = z
  .string({ error: "Enter a password" })
  .min(8, "Use at least 8 characters")
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use at most 72 characters");

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string({ error: "Enter your password" }).min(1, "Enter your password").max(200),
});

export type ILoginInput = z.infer<typeof loginSchema>;
