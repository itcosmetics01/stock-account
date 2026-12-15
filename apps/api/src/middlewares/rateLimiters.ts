import type { Request } from "express";
import { ipKeyGenerator, rateLimit, type Options } from "express-rate-limit";
import { AppError } from "../errors/AppError.js";

const ONE_MINUTE = 60_000;

/** Groups IPv6 addresses by subnet, as express-rate-limit recommends. */
const ipKey = (req: Request): string => ipKeyGenerator(req.ip ?? "unknown");

const emailOf = (body: unknown): string =>
  typeof body === "object" && body !== null && "email" in body && typeof body.email === "string"
    ? body.email
    : "";

const rateLimitError =
  (message?: string): Options["handler"] =>
  (_req, _res, next) => {
    next(AppError.tooManyRequests(message));
  };

const common = {
  windowMs: ONE_MINUTE,
  standardHeaders: "draft-8",
  legacyHeaders: false,
} as const;

const LOGIN_MESSAGE = "Too many sign-in attempts. Try again in a minute.";

/** 5 failed sign-ins a minute for one email from one IP. Successful sign-ins don't count. */
export const loginAttemptLimiter = rateLimit({
  ...common,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${ipKey(req)}|${emailOf(req.body)}`,
  handler: rateLimitError(LOGIN_MESSAGE),
});

/** A wider net against one IP trying many emails. */
export const loginIpLimiter = rateLimit({
  ...common,
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: ipKey,
  handler: rateLimitError(LOGIN_MESSAGE),
});

/** About 300 requests a minute per signed-in user. Mount after `requireAuth`. */
export const apiLimiter = rateLimit({
  ...common,
  limit: 300,
  keyGenerator: (req) => req.auth?.userId ?? ipKey(req),
  handler: rateLimitError(),
});
