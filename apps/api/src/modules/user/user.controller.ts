import type { Request, Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { UserService } from "./user.service.js";
import type { UserValidation } from "./user.validation.js";

const list = async (req: Request, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, { message: "Users", data: await UserService.list(businessId) });
};

const create = async (req: IValidatedRequest<typeof UserValidation.create>, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    statusCode: 201,
    message: "User created",
    data: await UserService.create(businessId, req.body),
  });
};

const update = async (req: IValidatedRequest<typeof UserValidation.update>, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "User updated",
    data: await UserService.update(businessId, req.params.id, req.body),
  });
};

const remove = async (req: IValidatedRequest<typeof UserValidation.remove>, res: Response) => {
  const { businessId, userId } = getAuth(req);
  sendResponse(res, {
    message: "User deleted",
    data: await UserService.remove(businessId, userId, req.params.id),
  });
};

export const UserController = { list, create, update, remove };
