import type { Request, Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { SettingsService } from "./settings.service.js";
import type { SettingsValidation } from "./settings.validation.js";

const get = async (req: Request, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, { message: "Settings", data: await SettingsService.get(businessId) });
};

const update = async (req: IValidatedRequest<typeof SettingsValidation.update>, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, {
    message: "Settings saved",
    data: await SettingsService.update(businessId, req.body),
  });
};

export const SettingsController = { get, update };
