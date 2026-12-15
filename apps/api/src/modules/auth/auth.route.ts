import { Router } from "express";
import { loginAttemptLimiter, loginIpLimiter } from "../../middlewares/rateLimiters.js";
import { requireAuth } from "../../middlewares/requireAuth.js";
import { validateRequest } from "../../middlewares/validateRequest.js";
import { AuthController } from "./auth.controller.js";
import { AuthValidation } from "./auth.validation.js";

const router = Router();

router.post(
  "/login",
  loginIpLimiter,
  validateRequest(AuthValidation.login),
  loginAttemptLimiter,
  AuthController.login,
);
router.post("/logout", AuthController.logout);
router.get("/me", requireAuth, AuthController.me);

export const AuthRoutes = router;
