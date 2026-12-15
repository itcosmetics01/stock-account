import type { IApiError } from "@stock-sales/shared";
import type { ErrorRequestHandler } from "express";
import { env } from "../config/env.js";
import { toAppError } from "../errors/toAppError.js";

/** The single place errors become responses: `{ success: false, error: { code, message } }`. */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const appError = toAppError(error);
  if (appError.statusCode >= 500) req.log.error({ err: error }, "Unhandled error");

  const body: IApiError = {
    success: false,
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.fields && { fields: appError.fields }),
    },
  };

  // Stack traces help locally; they never leave the server in production.
  const debug =
    env.NODE_ENV === "development" && appError.statusCode >= 500 && error instanceof Error
      ? { stack: error.stack }
      : {};

  res.status(appError.statusCode).json({ ...body, ...debug });
};
