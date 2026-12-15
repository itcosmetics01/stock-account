import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { ProductController } from "./product.controller.js";
import { ProductValidation } from "./product.validation.js";

const router = Router();

router.get("/", validateRequest(ProductValidation.list), ProductController.list);
router.get(
  "/by-barcode/:code",
  validateRequest(ProductValidation.getByBarcode),
  ProductController.getByBarcode,
);
router.get("/:id", validateRequest(ProductValidation.getById), ProductController.getById);
router.post("/", validateRequest(ProductValidation.create), ProductController.create);
router.patch("/:id", validateRequest(ProductValidation.update), ProductController.update);
router.delete(
  "/:id",
  requireOwner,
  validateRequest(ProductValidation.remove),
  ProductController.remove,
);

export const ProductRoutes = router;
