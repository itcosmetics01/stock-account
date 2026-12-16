import type { CookieOptions, Response } from "express";
import { SESSION_COOKIE_NAME } from "@stock-sales/shared";
import { jwtVerify, SignJWT } from "jose";
import { env } from "../config/env.js";

/**
 * Sessions: an HS256 JWT holding the user id, in an httpOnly cookie.
 * They last 30 days and slide forward: `requireAuth` re-issues the cookie once a day of use.
 */
export { SESSION_COOKIE_NAME };
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
export const SESSION_REFRESH_AFTER_SECONDS = 60 * 60 * 24;

const secretKey = new TextEncoder().encode(env.JWT_SECRET);

export interface ISessionPayload {
  userId: string;
  /** Seconds since the epoch. */
  issuedAt: number;
}

const signSessionToken = (userId: string): Promise<string> =>
  new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(secretKey);

/** Returns the payload of a valid, unexpired token, or null. */
export const verifySessionToken = async (token: string): Promise<ISessionPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, secretKey, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.iat !== "number") return null;
    return { userId: payload.sub, issuedAt: payload.iat };
  } catch {
    return null;
  }
};

export const shouldRefreshSession = (session: ISessionPayload, now = Date.now()): boolean =>
  now / 1000 - session.issuedAt > SESSION_REFRESH_AFTER_SECONDS;

const cookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: "lax",
  path: "/",
});

export const setSessionCookie = async (res: Response, userId: string): Promise<void> => {
  const token = await signSessionToken(userId);
  res.cookie(SESSION_COOKIE_NAME, token, {
    ...cookieOptions(),
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
};

export const clearSessionCookie = (res: Response): void => {
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
};
