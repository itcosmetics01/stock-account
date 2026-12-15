import { Router } from "express";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { SummaryController } from "./summary.controller.js";
import { SummaryValidation } from "./summary.validation.js";

const router = Router();

router.get("/", validateRequest(SummaryValidation.get), SummaryController.get);

export const SummaryRoutes = router;
