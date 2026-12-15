import { Prisma } from "../generated/prisma/client.js";
import { AppError } from "./AppError.js";

/** body-parser errors carry a `type` and an HTTP `status`. */
const isBodyParserError = (error: unknown): error is { type: string; status: number } =>
  typeof error === "object" &&
  error !== null &&
  "type" in error &&
  typeof error.type === "string" &&
  "status" in error;

/** Maps any thrown value to an AppError. Unknown errors become a generic 500. */
export const toAppError = (error: unknown): AppError => {
  if (error instanceof AppError) return error;

  if (isBodyParserError(error)) {
    if (error.type === "entity.parse.failed") {
      return new AppError(400, "INVALID_JSON", "The request body is not valid JSON");
    }
    if (error.type === "entity.too.large") {
      return new AppError(413, "PAYLOAD_TOO_LARGE", "The request body is too large");
    }
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    switch (error.code) {
      case "P2002": // unique constraint
        return AppError.conflict("This already exists");
      case "P2003": // foreign key constraint
        return AppError.conflict("This record is still used by other records");
      case "P2025": // record to update or delete not found
        return AppError.notFound();
    }
  }

  return new AppError(500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
};

/** True for a unique-constraint violation (Prisma P2002). */
export const isUniqueViolation = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
