import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { SaleController } from "./sale.controller.js";
import { SaleValidation } from "./sale.validation.js";

const router = Router();

router.get("/", validateRequest(SaleValidation.list), SaleController.list);
router.get("/:id", validateRequest(SaleValidation.getById), SaleController.getById);
router.post("/", validateRequest(SaleValidation.create), SaleController.create);
router.patch("/:id", validateRequest(SaleValidation.update), SaleController.update);
router.patch(
  "/:id/status",
  validateRequest(SaleValidation.updateStatus),
  SaleController.updateStatus,
);
router.delete("/:id", requireOwner, validateRequest(SaleValidation.remove), SaleController.remove);
router.post(
  "/:id/restore",
  requireOwner,
  validateRequest(SaleValidation.restore),
  SaleController.restore,
);

export const SaleRoutes = router;
