/**
 * The one place the browser talks to the API.
 *
 * Every call goes to the same-origin `/api/*` path, which Next.js proxies to the API, so the
 * session cookie stays first-party. Successful calls resolve to the API's envelope
 * (`{ success, message, data, meta }`); failures throw an `ApiError`.
 */
import type { IApiError, IApiErrorCode, IApiSuccess } from "@stock-sales/shared";

const API_BASE_PATH = "/api";

/** The API's error codes, plus the two that only happen in the browser. */
export type IApiClientErrorCode = IApiErrorCode | "NETWORK_ERROR" | "UNEXPECTED_RESPONSE";

export type IQueryParams = Record<string, string | number | boolean | null | undefined>;

interface IRequestOptions {
  query?: IQueryParams | undefined;
  body?: unknown;
  signal?: AbortSignal | undefined;
}

export class ApiError extends Error {
  override readonly name = "ApiError";
  /** HTTP status; 0 when the request never got an answer. */
  readonly status: number;
  readonly code: IApiClientErrorCode;
  /** Validation messages by field: `quantity`, `newProduct.name`, `query.limit`... */
  readonly fields: Readonly<Record<string, string>>;

  constructor(options: {
    status: number;
    code: IApiClientErrorCode;
    message: string;
    fields?: Record<string, string> | undefined;
  }) {
    super(options.message);
    this.status = options.status;
    this.code = options.code;
    this.fields = options.fields ?? {};
  }

  /** The session is missing or expired: the user has to sign in again. */
  get isSignedOut(): boolean {
    return this.code === "UNAUTHORIZED";
  }

  get hasFieldErrors(): boolean {
    return Object.keys(this.fields).length > 0;
  }
}

export const isApiError = (error: unknown): error is ApiError => error instanceof ApiError;

/** A message that is always safe to show in a toast. */
export const errorMessageOf = (error: unknown): string =>
  isApiError(error) ? error.message : "Something went wrong. Please try again.";

/** `{ q: "nut", limit: 20, cursor: undefined }` → `?q=nut&limit=20`. Empty values are left out. */
export const toQueryString = (query: IQueryParams | undefined): string => {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const queryString = params.toString();
  return queryString ? `?${queryString}` : "";
};

/** `/products/by-barcode/123 45` → the path with each dynamic segment encoded. */
export const apiPath = (strings: TemplateStringsArray, ...values: (string | number)[]): string =>
  strings.reduce(
    (path, part, index) =>
      path + part + (index < values.length ? encodeURIComponent(String(values[index])) : ""),
    "",
  );

const isErrorEnvelope = (payload: unknown): payload is IApiError =>
  typeof payload === "object" &&
  payload !== null &&
  (payload as { success?: unknown }).success === false &&
  typeof (payload as { error?: { message?: unknown } }).error?.message === "string";

const isSuccessEnvelope = (payload: unknown): payload is IApiSuccess<unknown, unknown> =>
  typeof payload === "object" &&
  payload !== null &&
  (payload as { success?: unknown }).success === true;

/** Sends the request. A connection failure becomes an `ApiError` with status 0. */
const send = async (
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  { query, body, signal }: IRequestOptions,
): Promise<Response> => {
  try {
    return await fetch(`${API_BASE_PATH}${path}${toQueryString(query)}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (error) {
    // A cancelled query is not an error to report: let TanStack Query see the abort.
    if (signal?.aborted) throw error;
    throw new ApiError({
      status: 0,
      code: "NETWORK_ERROR",
      message: "Can't reach the server. Check your connection and try again.",
    });
  }
};

/** Turns a failed response into an `ApiError`, using the API's error envelope when there is one. */
const toApiError = (response: Response, payload: unknown): ApiError => {
  if (isErrorEnvelope(payload)) {
    return new ApiError({
      status: response.status,
      code: payload.error.code,
      message: payload.error.message,
      fields: payload.error.fields,
    });
  }
  return new ApiError({
    status: response.status,
    code: "UNEXPECTED_RESPONSE",
    message:
      response.status >= 500
        ? "The server had a problem. Please try again in a moment."
        : "Something went wrong. Please try again.",
  });
};

const request = async <TData, TMeta = undefined>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  options: IRequestOptions = {},
): Promise<IApiSuccess<TData, TMeta>> => {
  const response = await send(method, path, options);
  const payload: unknown = await response.json().catch(() => null);
  if (response.ok && isSuccessEnvelope(payload)) return payload as IApiSuccess<TData, TMeta>;
  throw toApiError(response, payload);
};

export interface IDownloadedFile {
  blob: Blob;
  filename: string;
}

/** `attachment; filename="stock-sales.xlsx"` → "stock-sales.xlsx". */
export const filenameFromContentDisposition = (header: string | null, fallback: string): string =>
  /filename="?([^";]+)"?/i.exec(header ?? "")?.[1]?.trim() || fallback;

/** A file download (the Excel export). Errors are thrown as `ApiError`, like every other call. */
const download = async (
  path: string,
  options: Omit<IRequestOptions, "body"> = {},
): Promise<IDownloadedFile> => {
  const response = await send("GET", path, options);
  if (!response.ok) {
    const payload: unknown = await response.json().catch(() => null);
    throw toApiError(response, payload);
  }
  const fallbackName = path.split("/").pop() || "download";
  return {
    blob: await response.blob(),
    filename: filenameFromContentDisposition(
      response.headers.get("Content-Disposition"),
      fallbackName,
    ),
  };
};

export const apiClient = {
  get: <TData, TMeta = undefined>(path: string, options?: Omit<IRequestOptions, "body">) =>
    request<TData, TMeta>("GET", path, options),
  post: <TData>(path: string, body?: unknown, options?: Omit<IRequestOptions, "body">) =>
    request<TData>("POST", path, { ...options, body }),
  patch: <TData>(path: string, body: unknown, options?: Omit<IRequestOptions, "body">) =>
    request<TData>("PATCH", path, { ...options, body }),
  delete: <TData>(path: string, options?: Omit<IRequestOptions, "body">) =>
    request<TData>("DELETE", path, options),
  download,
};
