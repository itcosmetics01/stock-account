import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { StockService } from "./stock.service.js";
import type { StockValidation } from "./stock.validation.js";

type IRequest<TKey extends keyof typeof StockValidation> = IValidatedRequest<
  (typeof StockValidation)[TKey]
>;

const count = async (req: IRequest<"count">, res: Response) => {
  const { businessId } = getAuth(req);
  const result = await StockService.count(businessId, req.body);
  sendResponse(res, {
    statusCode: result.adjustment ? 201 : 200,
    message: result.adjustment ? "Stock count saved" : "Stock already matches the count",
    data: result,
  });
};

const countBatch = async (req: IRequest<"countBatch">, res: Response) => {
  const { businessId } = getAuth(req);
  const results = await StockService.countBatch(businessId, req.body);
  const changed = results.filter((result) => result.adjustment).length;
  sendResponse(res, {
    statusCode: changed > 0 ? 201 : 200,
    message: `${changed} of ${results.length} products adjusted`,
    data: results,
  });
};

const listAdjustments = async (req: IRequest<"listAdjustments">, res: Response) => {
  const { businessId } = getAuth(req);
  const { items, meta } = await StockService.listAdjustments(businessId, req.query);
  sendResponse(res, { message: "Stock adjustments", data: items, meta });
};

const createAdjustment = async (req: IRequest<"createAdjustment">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Adjustment saved",
    data: await StockService.createAdjustment(businessId, req.body),
  });
};

const removeAdjustment = async (req: IRequest<"removeAdjustment">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Adjustment deleted",
    data: await StockService.removeAdjustment(businessId, req.params.id),
  });
};

const restoreAdjustment = async (req: IRequest<"restoreAdjustment">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Adjustment restored",
    data: await StockService.restoreAdjustment(businessId, req.params.id),
  });
};

export const StockController = {
  count,
  countBatch,
  listAdjustments,
  createAdjustment,
  removeAdjustment,
  restoreAdjustment,
};
