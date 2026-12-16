import { describe, expect, it } from "vitest";
import { getCentreCrop, scaleToFit } from "./getCentreCrop";

describe("getCentreCrop", () => {
  it("centres the crop in the frame", () => {
    expect(getCentreCrop(1920, 1080, 0.8, 0.6)).toEqual({
      x: 192,
      y: 216,
      width: 1536,
      height: 648,
    });
  });

  it("uses the same fraction for both sides by default", () => {
    expect(getCentreCrop(1000, 500, 0.5)).toEqual({ x: 250, y: 125, width: 500, height: 250 });
  });

  it("covers the whole frame at 1", () => {
    expect(getCentreCrop(640, 480, 1)).toEqual({ x: 0, y: 0, width: 640, height: 480 });
  });
});

describe("scaleToFit", () => {
  it("scales the longer side down to the limit", () => {
    expect(scaleToFit(2000, 1000, 1000)).toBe(0.5);
    expect(scaleToFit(1000, 4000, 1000)).toBe(0.25);
  });

  it("never enlarges", () => {
    expect(scaleToFit(300, 200, 1000)).toBe(1);
  });
});
