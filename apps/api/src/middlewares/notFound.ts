import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.js";

export const notFound: RequestHandler = (req) => {
  throw AppError.notFound(`Route ${req.method} ${req.path}`);
};
