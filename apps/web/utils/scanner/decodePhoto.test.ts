import { describe, expect, it } from "vitest";
import { findCodeReadTwice, PHOTO_ATTEMPTS } from "./decodePhoto";

describe("PHOTO_ATTEMPTS", () => {
  it("tries the 60%, 30%, 85% and full crops, each upright and turned", () => {
    expect(PHOTO_ATTEMPTS.map(({ fraction, rotation }) => `${fraction}@${rotation}`)).toEqual([
      "0.6@0",
      "0.6@90",
      "0.3@0",
      "0.3@90",
      "0.85@0",
      "0.85@90",
      "1@0",
      "1@90",
    ]);
  });
});

describe("findCodeReadTwice", () => {
  const reader = (results: Record<string, string[]>) => {
    const tried: string[] = [];
    const read = (attempt: string) => {
      tried.push(attempt);
      return Promise.resolve(results[attempt] ?? []);
    };
    return { read, tried };
  };

  it("returns the first code two attempts agree on, and stops there", async () => {
    const { read, tried } = reader({ a: ["123"], b: [], c: ["123"], d: ["123"] });
    await expect(findCodeReadTwice(["a", "b", "c", "d"], read)).resolves.toBe("123");
    expect(tried).toEqual(["a", "b", "c"]);
  });

  it("returns null when no code is read twice", async () => {
    const { read } = reader({ a: ["123"], b: ["128"], c: [] });
    await expect(findCodeReadTwice(["a", "b", "c"], read)).resolves.toBeNull();
  });

  it("doesn't count one attempt that found the same code twice", async () => {
    const { read } = reader({ a: ["123", "123"], b: [] });
    await expect(findCodeReadTwice(["a", "b"], read)).resolves.toBeNull();
  });
});
