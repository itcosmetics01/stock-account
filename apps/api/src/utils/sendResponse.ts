import type { IApiSuccess } from "@stock-sales/shared";
import type { Response } from "express";

interface ISendResponseOptions<TData, TMeta> {
  statusCode?: number;
  message: string;
  data: TData;
  meta?: TMeta;
}

/** Sends `{ success: true, message, data, meta? }`, the shape of every successful response. */
export const sendResponse = <TData, TMeta = undefined>(
  res: Response,
  { statusCode = 200, message, data, meta }: ISendResponseOptions<TData, TMeta>,
): void => {
  const body: IApiSuccess<TData, TMeta> = {
    success: true,
    message,
    data,
    ...(meta !== undefined && { meta }),
  };
  res.status(statusCode).json(body);
};
