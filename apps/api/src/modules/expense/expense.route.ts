import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { ExpenseController } from "./expense.controller.js";
import { ExpenseValidation } from "./expense.validation.js";

const router = Router();

router.get("/", validateRequest(ExpenseValidation.list), ExpenseController.list);
router.get("/:id", validateRequest(ExpenseValidation.getById), ExpenseController.getById);
router.post("/", validateRequest(ExpenseValidation.create), ExpenseController.create);
router.patch("/:id", validateRequest(ExpenseValidation.update), ExpenseController.update);
router.delete(
  "/:id",
  requireOwner,
  validateRequest(ExpenseValidation.remove),
  ExpenseController.remove,
);
router.post(
  "/:id/restore",
  requireOwner,
  validateRequest(ExpenseValidation.restore),
  ExpenseController.restore,
);

export const ExpenseRoutes = router;
