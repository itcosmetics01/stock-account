import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { UserController } from "./user.controller.js";
import { UserValidation } from "./user.validation.js";

const router = Router();

// Managing users is for owners only.
router.use(requireOwner);
router.get("/", UserController.list);
router.post("/", validateRequest(UserValidation.create), UserController.create);
router.patch("/:id", validateRequest(UserValidation.update), UserController.update);
router.delete("/:id", validateRequest(UserValidation.remove), UserController.remove);

export const UserRoutes = router;
