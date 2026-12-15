import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const BCRYPT_COST = 12;

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, BCRYPT_COST);

export const verifyPassword = (password: string, passwordHash: string): Promise<boolean> =>
  bcrypt.compare(password, passwordHash);

let dummyHash: Promise<string> | undefined;

/**
 * A real hash to compare against when the email is unknown, so "no such user" takes as long as
 * "wrong password" and response times don't reveal which emails exist.
 */
export const getDummyPasswordHash = (): Promise<string> =>
  (dummyHash ??= hashPassword(randomUUID()));
