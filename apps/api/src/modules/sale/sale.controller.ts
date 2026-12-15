import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { SaleService } from "./sale.service.js";
import type { SaleValidation } from "./sale.validation.js";

type IRequest<TKey extends keyof typeof SaleValidation> = IValidatedRequest<
  (typeof SaleValidation)[TKey]
>;

const list = async (req: IRequest<"list">, res: Response) => {
  const { businessId } = getAuth(req);
  const { items, meta } = await SaleService.list(businessId, req.query);
  sendResponse(res, { message: "Sales", data: items, meta });
};

const getById = async (req: IRequest<"getById">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Sale",
    data: await SaleService.getById(businessId, req.params.id),
  });
};

const create = async (req: IRequest<"create">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Sale saved",
    data: await SaleService.create(businessId, req.body),
  });
};

const update = async (req: IRequest<"update">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Sale saved",
    data: await SaleService.update(businessId, req.params.id, req.body),
  });
};

const updateStatus = async (req: IRequest<"updateStatus">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Sale updated",
    data: await SaleService.updateStatus(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IRequest<"remove">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Sale deleted",
    data: await SaleService.remove(businessId, req.params.id),
  });
};

const restore = async (req: IRequest<"restore">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Sale restored",
    data: await SaleService.restore(businessId, req.params.id),
  });
};

export const SaleController = { list, getById, create, update, updateStatus, remove, restore };
