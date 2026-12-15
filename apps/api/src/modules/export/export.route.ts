import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { ExportController } from "./export.controller.js";
import { ExportValidation } from "./export.validation.js";

const router = Router();

router.get(
  "/",
  requireOwner,
  validateRequest(ExportValidation.download),
  ExportController.download,
);

export const ExportRoutes = router;
