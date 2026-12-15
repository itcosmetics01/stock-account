import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { HealthService } from "./health.service.js";

const check = async (_req: Request, res: Response) => {
  const health = await HealthService.check();
  sendResponse(res, {
    statusCode: health.status === "ok" ? 200 : 503,
    message: health.status === "ok" ? "API is healthy" : "Database is unreachable",
    data: health,
  });
};

export const HealthController = { check };
