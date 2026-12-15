import type { IRole } from "@stock-sales/shared";
import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.js";
import { getAuth } from "../utils/getAuth.js";

/** Use after `requireAuth`. Staff can't delete, change settings, export or manage users. */
export const requireRole =
  (...roles: IRole[]): RequestHandler =>
  (req, _res, next) => {
    if (!roles.includes(getAuth(req).role)) {
      throw AppError.forbidden(
        roles.length === 1 && roles[0] === "OWNER" ? "Only the owner can do this" : undefined,
      );
    }
    next();
  };

export const requireOwner = requireRole("OWNER");
