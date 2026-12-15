/** Every successful response: `{ success: true, message, data, meta? }`. */
export interface IApiSuccess<TData, TMeta = undefined> {
  success: true;
  message: string;
  data: TData;
  meta?: TMeta;
}

/** Every error: `{ success: false, error: { code, message, fields? } }`. */
export interface IApiError {
  success: false;
  error: {
    code: IApiErrorCode;
    message: string;
    /**
     * Validation messages by field. Body fields use their path ("newProduct.name");
     * query and params fields are prefixed ("query.limit").
     */
    fields?: Record<string, string>;
  };
}

export type IApiErrorCode =
  | "VALIDATION_ERROR"
  | "INVALID_JSON"
  | "INVALID_CREDENTIALS"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMITED"
  | "INTERNAL_ERROR";

/** Lists that page with `?limit&cursor`. Pass `nextCursor` back as `cursor`; null = last page. */
export interface ICursorMeta {
  nextCursor: string | null;
}

/** Returned by DELETE on soft-deletable records. POST `/:id/restore` undoes it. */
export interface IDeletedView {
  id: string;
  deletedAt: string;
}
