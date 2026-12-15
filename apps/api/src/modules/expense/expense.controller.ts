import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { ExpenseService } from "./expense.service.js";
import type { ExpenseValidation } from "./expense.validation.js";

type IRequest<TKey extends keyof typeof ExpenseValidation> = IValidatedRequest<
  (typeof ExpenseValidation)[TKey]
>;

const list = async (req: IRequest<"list">, res: Response) => {
  const { businessId } = getAuth(req);
  const { items, meta } = await ExpenseService.list(businessId, req.query);
  sendResponse(res, { message: "Expenses", data: items, meta });
};

const getById = async (req: IRequest<"getById">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Expense",
    data: await ExpenseService.getById(businessId, req.params.id),
  });
};

const create = async (req: IRequest<"create">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "Expense saved",
    data: await ExpenseService.create(businessId, req.body),
  });
};

const update = async (req: IRequest<"update">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Expense saved",
    data: await ExpenseService.update(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IRequest<"remove">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Expense deleted",
    data: await ExpenseService.remove(businessId, req.params.id),
  });
};

const restore = async (req: IRequest<"restore">, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Expense restored",
    data: await ExpenseService.restore(businessId, req.params.id),
  });
};

export const ExpenseController = { list, getById, create, update, remove, restore };
