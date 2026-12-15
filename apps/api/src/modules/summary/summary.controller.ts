import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { SummaryService } from "./summary.service.js";
import type { SummaryValidation } from "./summary.validation.js";

const get = async (req: IValidatedRequest<typeof SummaryValidation.get>, res: Response) => {
  const { businessId } = getAuth(req);
  sendResponse(res, { message: "Summary", data: await SummaryService.get(businessId, req.query) });
};

export const SummaryController = { get };
