import { AppError } from "../errors/AppError.js";
import type { IAuthContext } from "../modules/auth/auth.interface.js";

/**
 * The signed-in user, from the verified session (set by `requireAuth`).
 *
 * This is the only source of `businessId`: every service call is scoped with
 * `getAuth(req).businessId`, never with an id taken from the URL or the body.
 */
export const getAuth = (req: { auth?: IAuthContext | undefined }): IAuthContext => {
  if (!req.auth) throw AppError.unauthorized();
  return req.auth;
};
