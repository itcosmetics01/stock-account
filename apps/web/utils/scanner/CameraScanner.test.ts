import { describe, expect, it } from "vitest";
import { cameraStatusOfError } from "./CameraScanner";

describe("cameraStatusOfError", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "no-camera"],
    ["OverconstrainedError", "no-camera"],
    ["NotSupportedError", "no-camera"],
    ["NotReadableError", "busy"],
    ["AbortError", "busy"],
    ["TypeError", "failed"],
  ] as const)("maps %s to %s", (name, status) => {
    expect(cameraStatusOfError(new DOMException("camera", name))).toBe(status);
  });

  it("treats anything else as failed", () => {
    expect(cameraStatusOfError("boom")).toBe("failed");
    expect(cameraStatusOfError(null)).toBe("failed");
  });
});
