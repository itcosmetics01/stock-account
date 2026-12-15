import type { RequestHandler } from "express";
import { AppError } from "../errors/AppError.js";
import { prisma } from "../lib/prisma.js";
import {
  clearSessionCookie,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  shouldRefreshSession,
  verifySessionToken,
} from "../utils/session.js";

/** cookie-parser types `req.cookies` as `any`, so narrow it before use. */
const readCookie = (cookies: unknown, name: string): string | undefined => {
  if (typeof cookies !== "object" || cookies === null) return undefined;
  const value = (cookies as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
};

/**
 * Lets the request through only with a valid session, and sets `req.auth`.
 * The user is re-read on every request, so a deleted user or a role change applies at once.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = readCookie(req.cookies, SESSION_COOKIE_NAME);
  if (!token) throw AppError.unauthorized();

  const session = await verifySessionToken(token);
  const user = session
    ? await prisma.user.findUnique({
        where: { id: session.userId },
        select: { id: true, businessId: true, role: true },
      })
    : null;

  if (!session || !user) {
    clearSessionCookie(res);
    throw AppError.unauthorized("Your session has expired. Please sign in again.");
  }

  req.auth = { userId: user.id, businessId: user.businessId, role: user.role };
  if (shouldRefreshSession(session)) await setSessionCookie(res, user.id);
  next();
};
