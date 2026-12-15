import { AppError } from "../../errors/AppError.js";
import type { User } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";
import { hashPassword } from "../../utils/password.js";
import type { ICreateUserInput, IUpdateUserInput, IUserView } from "./user.interface.js";
import { toUserView } from "./user.mapper.js";

const findOwnedOrThrow = async (businessId: string, id: string): Promise<User> => {
  const user = await prisma.user.findFirst({ where: { id, businessId } });
  if (!user) throw AppError.notFound("User");
  return user;
};

/** A business must always keep at least one owner. */
const assertAnotherOwner = async (businessId: string, exceptId: string): Promise<void> => {
  const otherOwners = await prisma.user.count({
    where: { businessId, role: "OWNER", NOT: { id: exceptId } },
  });
  if (otherOwners === 0) throw AppError.conflict("The business needs at least one owner");
};

const list = async (businessId: string): Promise<IUserView[]> => {
  const users = await prisma.user.findMany({
    where: { businessId },
    orderBy: { createdAt: "asc" },
  });
  return users.map(toUserView);
};

const create = async (businessId: string, input: ICreateUserInput): Promise<IUserView> => {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) throw AppError.conflict("A user with this email already exists");

  const user = await prisma.user.create({
    data: {
      businessId,
      name: input.name,
      email: input.email,
      role: input.role,
      passwordHash: await hashPassword(input.password),
    },
  });
  return toUserView(user);
};

const update = async (
  businessId: string,
  id: string,
  input: IUpdateUserInput,
): Promise<IUserView> => {
  const user = await findOwnedOrThrow(businessId, id);
  if (user.role === "OWNER" && input.role === "STAFF") await assertAnotherOwner(businessId, id);

  const updated = await prisma.user.update({
    where: { id, businessId },
    data: {
      name: input.name,
      role: input.role,
      ...(input.password !== undefined && { passwordHash: await hashPassword(input.password) }),
    },
  });
  return toUserView(updated);
};

const remove = async (businessId: string, actorId: string, id: string): Promise<{ id: string }> => {
  if (id === actorId) throw AppError.badRequest("You can't delete your own account");
  const user = await findOwnedOrThrow(businessId, id);
  if (user.role === "OWNER") await assertAnotherOwner(businessId, id);
  await prisma.user.delete({ where: { id, businessId } });
  return { id };
};

export const UserService = { list, create, update, remove };
