import type { IApiErrorCode } from "@stock-sales/shared";

/**
 * An expected error with an HTTP status. Throw it anywhere (services, middlewares, controllers):
 * the error handler turns it into `{ success: false, error: { code, message, fields? } }`.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: IApiErrorCode;
  readonly fields: Record<string, string> | undefined;

  constructor(
    statusCode: number,
    code: IApiErrorCode,
    message: string,
    fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
  }

  static badRequest(message: string, fields?: Record<string, string>) {
    return new AppError(400, "VALIDATION_ERROR", message, fields);
  }

  static validation(fields: Record<string, string>) {
    return new AppError(400, "VALIDATION_ERROR", "Please check the highlighted fields", fields);
  }

  static unauthorized(message = "Please sign in") {
    return new AppError(401, "UNAUTHORIZED", message);
  }

  static invalidCredentials() {
    return new AppError(401, "INVALID_CREDENTIALS", "Wrong email or password");
  }

  static forbidden(message = "You don't have permission to do this") {
    return new AppError(403, "FORBIDDEN", message);
  }

  /** Also used for records of another business, so we never reveal that they exist. */
  static notFound(what = "Record") {
    return new AppError(404, "NOT_FOUND", `${what} not found`);
  }

  static conflict(message: string) {
    return new AppError(409, "CONFLICT", message);
  }

  static tooManyRequests(message = "Too many requests. Try again in a minute.") {
    return new AppError(429, "RATE_LIMITED", message);
  }
}
