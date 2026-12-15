import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { ShipmentController } from "./shipment.controller.js";
import { ShipmentValidation } from "./shipment.validation.js";

const router = Router();

router.get("/", validateRequest(ShipmentValidation.list), ShipmentController.list);
router.get("/next-code", ShipmentController.getNextCode);
router.get("/:id", validateRequest(ShipmentValidation.getById), ShipmentController.getById);
router.post("/", validateRequest(ShipmentValidation.create), ShipmentController.create);
router.patch("/:id", validateRequest(ShipmentValidation.update), ShipmentController.update);
router.delete(
  "/:id",
  requireOwner,
  validateRequest(ShipmentValidation.remove),
  ShipmentController.remove,
);
router.post(
  "/:id/restore",
  requireOwner,
  validateRequest(ShipmentValidation.restore),
  ShipmentController.restore,
);

export const ShipmentRoutes = router;
