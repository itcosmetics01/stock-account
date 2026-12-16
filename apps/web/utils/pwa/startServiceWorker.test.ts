import { describe, expect, it } from "vitest";
import { buildIdOfWorker } from "./startServiceWorker";

describe("buildIdOfWorker", () => {
  it("reads the build from the worker's script URL", () => {
    expect(buildIdOfWorker("https://stock.example.com/sw.js?v=mh3k2x1p")).toBe("mh3k2x1p");
  });

  it("is null for a worker registered without one, or no worker", () => {
    expect(buildIdOfWorker("https://stock.example.com/sw.js")).toBeNull();
    expect(buildIdOfWorker(undefined)).toBeNull();
  });
});
