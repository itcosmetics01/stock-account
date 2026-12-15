import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { StockController } from "./stock.controller.js";
import { StockValidation } from "./stock.validation.js";

const router = Router();

router.post("/count", validateRequest(StockValidation.count), StockController.count);
router.post(
  "/count/batch",
  validateRequest(StockValidation.countBatch),
  StockController.countBatch,
);
router.get(
  "/adjustments",
  validateRequest(StockValidation.listAdjustments),
  StockController.listAdjustments,
);
router.post(
  "/adjustments",
  validateRequest(StockValidation.createAdjustment),
  StockController.createAdjustment,
);
router.delete(
  "/adjustments/:id",
  requireOwner,
  validateRequest(StockValidation.removeAdjustment),
  StockController.removeAdjustment,
);
router.post(
  "/adjustments/:id/restore",
  requireOwner,
  validateRequest(StockValidation.restoreAdjustment),
  StockController.restoreAdjustment,
);

export const StockRoutes = router;
