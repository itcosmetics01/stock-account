import { AppError } from "../../errors/AppError.js";
import { prisma } from "../../lib/prisma.js";
import { getDummyPasswordHash, verifyPassword } from "../../utils/password.js";
import { toSettingsView } from "../settings/settings.mapper.js";
import { toUserView } from "../user/user.mapper.js";
import type { ILoginInput, IMeView } from "./auth.interface.js";

/** Checks the credentials. The error never says whether the email exists. */
const login = async ({ email, password }: ILoginInput): Promise<{ userId: string }> => {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });

  const passwordHash = user?.passwordHash ?? (await getDummyPasswordHash());
  const isValid = await verifyPassword(password, passwordHash);
  if (!user || !isValid) throw AppError.invalidCredentials();

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  return { userId: user.id };
};

const getMe = async (userId: string): Promise<IMeView> => {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: { business: true } });
  if (!user) throw AppError.unauthorized();
  return { user: toUserView(user), business: toSettingsView(user.business) };
};

export const AuthService = { login, getMe };
