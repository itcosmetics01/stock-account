import { afterEach, describe, expect, it, vi } from "vitest";
import {
  apiClient,
  ApiError,
  apiPath,
  errorMessageOf,
  filenameFromContentDisposition,
  toQueryString,
} from "./apiClient";

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const mockFetch = (implementation: () => Promise<Response>) => {
  const fetchMock = vi.fn(implementation);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("toQueryString", () => {
  it("leaves out empty values and encodes the rest", () => {
    expect(
      toQueryString({
        q: "caffè & co",
        limit: 20,
        cursor: undefined,
        filter: "",
        archived: false,
        x: null,
      }),
    ).toBe("?q=caff%C3%A8+%26+co&limit=20&archived=false");
  });

  it("returns an empty string when nothing is left", () => {
    expect(toQueryString(undefined)).toBe("");
    expect(toQueryString({ q: "" })).toBe("");
  });
});

describe("apiPath", () => {
  it("encodes each dynamic segment", () => {
    expect(apiPath`/products/by-barcode/${"12 34/5"}`).toBe("/products/by-barcode/12%2034%2F5");
  });
});

describe("filenameFromContentDisposition", () => {
  it("reads the filename, or falls back", () => {
    expect(
      filenameFromContentDisposition('attachment; filename="stock-sales-all-time.xlsx"', "x.xlsx"),
    ).toBe("stock-sales-all-time.xlsx");
    expect(filenameFromContentDisposition(null, "export.xlsx")).toBe("export.xlsx");
  });
});

describe("ApiError", () => {
  it("knows when the session is gone and when fields are invalid", () => {
    const signedOut = new ApiError({
      status: 401,
      code: "UNAUTHORIZED",
      message: "Please sign in",
    });
    const invalid = new ApiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Please check the highlighted fields",
      fields: { quantity: "At least 1" },
    });
    expect(signedOut.isSignedOut).toBe(true);
    expect(signedOut.hasFieldErrors).toBe(false);
    expect(invalid.isSignedOut).toBe(false);
    expect(invalid.hasFieldErrors).toBe(true);
  });

  it("gives a safe message for unknown errors", () => {
    expect(errorMessageOf(new TypeError("x is undefined"))).toBe(
      "Something went wrong. Please try again.",
    );
  });
});

describe("apiClient", () => {
  it("calls the same-origin /api path and returns the envelope", async () => {
    const fetchMock = mockFetch(() =>
      Promise.resolve(jsonResponse(200, { success: true, message: "Sales", data: [] })),
    );
    const result = await apiClient.get("/sales", { query: { filter: "unpaid" } });
    expect(result).toEqual({ success: true, message: "Sales", data: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/sales?filter=unpaid",
      expect.objectContaining({ method: "GET", credentials: "same-origin" }),
    );
  });

  it("sends JSON bodies", async () => {
    const fetchMock = mockFetch(() =>
      Promise.resolve(
        jsonResponse(201, { success: true, message: "Sale saved", data: { id: "1" } }),
      ),
    );
    await apiClient.post("/sales", { quantity: 2 });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/sales",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ quantity: 2 }),
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("throws the API's error, with its field messages", async () => {
    mockFetch(() =>
      Promise.resolve(
        jsonResponse(400, {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Please check the highlighted fields",
            fields: { quantity: "At least 1" },
          },
        }),
      ),
    );
    const error = await apiClient.post("/sales", {}).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_ERROR",
      fields: { quantity: "At least 1" },
    });
  });

  it("turns a dropped connection into a NETWORK_ERROR", async () => {
    mockFetch(() => Promise.reject(new TypeError("Failed to fetch")));
    await expect(apiClient.get("/sales")).rejects.toMatchObject({
      status: 0,
      code: "NETWORK_ERROR",
    });
  });

  it("explains a server failure that isn't JSON", async () => {
    mockFetch(() => Promise.resolve(new Response("Bad gateway", { status: 502 })));
    await expect(apiClient.get("/sales")).rejects.toMatchObject({
      status: 502,
      code: "UNEXPECTED_RESPONSE",
      message: "The server had a problem. Please try again in a moment.",
    });
  });

  it("downloads files with their name", async () => {
    mockFetch(() =>
      Promise.resolve(
        new Response("xlsx-bytes", {
          status: 200,
          headers: { "Content-Disposition": 'attachment; filename="stock-sales.xlsx"' },
        }),
      ),
    );
    const file = await apiClient.download("/export.xlsx", { query: { preset: "all_time" } });
    expect(file.filename).toBe("stock-sales.xlsx");
    expect(await file.blob.text()).toBe("xlsx-bytes");
  });
});
