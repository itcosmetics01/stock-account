/**
 * The "seen twice" rule. A blurry frame can decode to a wrong number, so a code is accepted only
 * when two reads in a row agree. Frames where nothing was read don't break the streak, but a read
 * more than `maxGapMs` old doesn't count.
 *
 *   const confirm = createReadConfirmer();
 *   confirm("4006381333931", now)      // false: first read
 *   confirm("4006381333931", now + 125) // true: read twice in a row
 */
export const createReadConfirmer = (maxGapMs = 1_000) => {
  let lastRead: { code: string; at: number } | undefined;

  return (code: string, now: number): boolean => {
    const isConfirmed =
      lastRead !== undefined && lastRead.code === code && now - lastRead.at <= maxGapMs;
    // After a confirmation the streak starts over, so a code can't confirm on every frame.
    lastRead = isConfirmed ? undefined : { code, at: now };
    return isConfirmed;
  };
};
