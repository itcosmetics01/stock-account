import { prisma } from "../../lib/prisma.js";
import type { IHealthStatus } from "./health.interface.js";

const check = async (): Promise<IHealthStatus> => {
  const uptimeSeconds = Math.round(process.uptime());
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "ok", database: "ok", uptimeSeconds };
  } catch {
    return { status: "degraded", database: "unreachable", uptimeSeconds };
  }
};

export const HealthService = { check };
