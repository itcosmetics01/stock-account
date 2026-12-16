/**
 * Stocktake counting: a code counts at most once every `cooldownMs`, so one item held in front of
 * the camera isn't counted twice. Identical items (12 jars, one barcode) are scanned one after
 * another, a moment apart.
 */
export const createCodeCooldown = (cooldownMs = 1_500) => {
  const lastCountedAt = new Map<string, number>();

  return (code: string, now: number): boolean => {
    const last = lastCountedAt.get(code);
    if (last !== undefined && now - last < cooldownMs) return false;
    lastCountedAt.set(code, now);
    return true;
  };
};
