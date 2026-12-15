import type { IRole } from "../enums.js";
import type { ISettingsView } from "./settings.types.js";

export interface IUserView {
  id: string;
  email: string;
  name: string;
  role: IRole;
  lastLoginAt: string | null;
  createdAt: string;
}

/** `GET /auth/me` and `POST /auth/login`. */
export interface IMeView {
  user: IUserView;
  business: ISettingsView;
}
