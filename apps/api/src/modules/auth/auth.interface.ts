import type { IRole } from "@stock-sales/shared";

export type { ILoginInput, IMeView } from "@stock-sales/shared";

/** Who is calling. Set by `requireAuth` from the verified session; read with `getAuth(req)`. */
export interface IAuthContext {
  userId: string;
  businessId: string;
  role: IRole;
}
