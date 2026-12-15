import type { Request, Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ShipmentService } from "./shipment.service.js";
import type { ShipmentValidation } from "./shipment.validation.js";

type IRequest<TKey extends keyof typeof ShipmentValidation> = IValidatedRequest<
  (typeof ShipmentValidation)[TKey]
>;

const list = async (req: IRequest<"list">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Shipments",
    data: await ShipmentService.list(businessId, req.query),
  });
};

const getNextCode = async (req: Request, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Next shipment code",
    data: await ShipmentService.getNextCode(businessId),
  });
};

const getById = async (req: IRequest<"getById">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Shipment",
    data: await ShipmentService.getById(businessId, req.params.id),
  });
};

const create = async (req: IRequest<"create">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Shipment created",
    data: await ShipmentService.create(businessId, req.body),
  });
};

const update = async (req: IRequest<"update">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Shipment saved",
    data: await ShipmentService.update(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IRequest<"remove">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Shipment deleted",
    data: await ShipmentService.remove(businessId, req.params.id),
  });
};

const restore = async (req: IRequest<"restore">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Shipment restored",
    data: await ShipmentService.restore(businessId, req.params.id),
  });
};

export const ShipmentController = { list, getNextCode, getById, create, update, remove, restore };
