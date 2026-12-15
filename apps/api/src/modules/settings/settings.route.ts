import { Router } from "express";
import { requireOwner } from "../../middlewares/requireRole.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { SettingsController } from "./settings.controller.js";
import { SettingsValidation } from "./settings.validation.js";

const router = Router();

router.use(requireOwner);
router.get("/", SettingsController.get);
router.patch("/", validateRequest(SettingsValidation.update), SettingsController.update);

export const SettingsRoutes = router;
