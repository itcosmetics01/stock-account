import type { User } from "../../generated/prisma/client.js";
import { toIsoOrNull } from "../../utils/dbValues.js";
import type { IUserView } from "./user.interface.js";

/** Never includes the password hash. */
export const toUserView = (user: User): IUserView => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  lastLoginAt: toIsoOrNull(user.lastLoginAt),
  createdAt: user.createdAt.toISOString(),
});
