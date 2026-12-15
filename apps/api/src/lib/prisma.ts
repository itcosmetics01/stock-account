import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";
import { type Prisma, PrismaClient } from "../generated/prisma/client.js";

const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });

/** The one Prisma client of the API. Import this; never create another `PrismaClient`. */
export const prisma = new PrismaClient({
  adapter,
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

/** Either the client or the `tx` of an interactive transaction: lets helpers run inside both. */
export type IDbClient = typeof prisma | Prisma.TransactionClient;
