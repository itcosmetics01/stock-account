import type { Request, Response } from "express";
import type { IValidatedRequest } from "../../middlewares/validateRequest.js";
import { getAuth } from "../../utils/getAuth.js";
import { sendResponse } from "../../utils/sendResponse.js";
import { clearSessionCookie, setSessionCookie } from "../../utils/session.js";
import { AuthService } from "./auth.service.js";
import type { AuthValidation } from "./auth.validation.js";

const login = async (req: IValidatedRequest<typeof AuthValidation.login>, res: Response) => {
  const { userId } = await AuthService.login(req.body);
  await setSessionCookie(res, userId);
  sendResponse(res, { message: "Signed in", data: await AuthService.getMe(userId) });
};

const logout = (_req: Request, res: Response) => {
  clearSessionCookie(res);
  sendResponse(res, { message: "Signed out", data: null });
};

const me = async (req: Request, res: Response) => {
  const { userId } = getAuth(req);
  sendResponse(res, { message: "Signed-in user", data: await AuthService.getMe(userId) });
};

export const AuthController = { login, logout, me };
