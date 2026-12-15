import type { IAuthContext } from "../modules/auth/auth.interface.js";

declare global {
  namespace Express {
    interface Request {
      /** Set by `requireAuth` from the verified session. Read it with `getAuth(req)`. */
      auth?: IAuthContext;
    }
  }
}

export {};
