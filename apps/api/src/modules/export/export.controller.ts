import type { Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { ExportService, XLSX_CONTENT_TYPE } from "./export.service.js";
import type { ExportValidation } from "./export.validation.js";

/** Sends the workbook as a download (not JSON). */
const download = async (
  req: IValidatedRequest<typeof ExportValidation.download>,
  res: Response,
) => {
  const { businessId } = getAuth(req);
  const file = await ExportService.build(businessId, req.query);
  res.setHeader("Content-Type", XLSX_CONTENT_TYPE);
  res.setHeader("Content-Disposition", `attachment; filename="${file.filename}"`);
  res.send(file.buffer);
};

export const ExportController = { download };
