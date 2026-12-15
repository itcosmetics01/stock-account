import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { PurchaseController } from "./purchase.controller.js";
import { PurchaseValidation } from "./purchase.validation.js";

const router = Router();

router.get("/", validateRequest(PurchaseValidation.list), PurchaseController.list);
router.get("/:id", validateRequest(PurchaseValidation.getById), PurchaseController.getById);
router.post("/", validateRequest(PurchaseValidation.create), PurchaseController.create);
router.patch("/:id", validateRequest(PurchaseValidation.update), PurchaseController.update);
router.delete(
  "/:id",
  requireOwner,
  validateRequest(PurchaseValidation.remove),
  PurchaseController.remove,
);
router.post(
  "/:id/restore",
  requireOwner,
  validateRequest(PurchaseValidation.restore),
  PurchaseController.restore,
);

export const PurchaseRoutes = router;
