import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ProductService } from "./product.service.js";
import type { ProductValidation } from "./product.validation.js";

type IRequest<TKey extends keyof typeof ProductValidation> = IValidatedRequest<
  (typeof ProductValidation)[TKey]
>;

const list = async (req: IRequest<"list">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Products",
    data: await ProductService.list(businessId, req.query),
  });
};

const getById = async (req: IRequest<"getById">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Product",
    data: await ProductService.getById(businessId, req.params.id),
  });
};

const getByBarcode = async (req: IRequest<"getByBarcode">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Product",
    data: await ProductService.getByBarcode(businessId, req.params.code),
  });
};

const create = async (req: IRequest<"create">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Product created",
    data: await ProductService.create(businessId, req.body),
  });
};

const update = async (req: IRequest<"update">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Product saved",
    data: await ProductService.update(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IRequest<"remove">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Product deleted",
    data: await ProductService.remove(businessId, req.params.id),
  });
};

export const ProductController = { list, getById, getByBarcode, create, update, remove };
