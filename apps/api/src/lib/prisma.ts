import { PrismaPg } from "@prisma/adapter-pg";
import { attachDatabasePool } from "@vercel/functions/db-connections";
import pg from "pg";
import { env } from "../config/env.js";
import { type Prisma, PrismaClient } from "../generated/prisma/client.js";

const pool = new pg.Pool({ connectionString: env.DATABASE_URL });

// On Vercel, a function instance that's idle is paused, and a paused pool can't close its idle
// connections, so they'd stay open on the database. This lets the pool close them before the
// pause. Anywhere else it does nothing.
attachDatabasePool(pool);

/** The one Prisma client of the API. Import this; never create another `PrismaClient`. */
export const prisma = new PrismaClient({
  // `$disconnect()` also closes the pool, as it would if the adapter had made it.
  adapter: new PrismaPg(pool, { disposeExternalPool: true }),
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

/** Either the client or the `tx` of an interactive transaction: lets helpers run inside both. */
export type IDbClient = typeof prisma | Prisma.TransactionClient;
