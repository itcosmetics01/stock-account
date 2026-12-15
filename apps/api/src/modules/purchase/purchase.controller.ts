import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { PurchaseService } from "./purchase.service.js";
import type { PurchaseValidation } from "./purchase.validation.js";

type IRequest<TKey extends keyof typeof PurchaseValidation> = IValidatedRequest<
  (typeof PurchaseValidation)[TKey]
>;

const list = async (req: IRequest<"list">, res: Response) => {
  const { businessId } = getAuth(req);
  const { items, meta } = await PurchaseService.list(businessId, req.query);
  sendResponse(res, { message: "Purchases", data: items, meta });
};

const getById = async (req: IRequest<"getById">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Purchase",
    data: await PurchaseService.getById(businessId, req.params.id),
  });
};

const create = async (req: IRequest<"create">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Stock added",
    data: await PurchaseService.create(businessId, req.body),
  });
};

const update = async (req: IRequest<"update">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Purchase saved",
    data: await PurchaseService.update(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IRequest<"remove">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Purchase deleted",
    data: await PurchaseService.remove(businessId, req.params.id),
  });
};

const restore = async (req: IRequest<"restore">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Purchase restored",
    data: await PurchaseService.restore(businessId, req.params.id),
  });
};

export const PurchaseController = { list, getById, create, update, remove, restore };
