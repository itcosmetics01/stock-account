import type { ICursorMeta } from "@stock-sales/shared";

interface ICursorQuery {
  limit: number;
  cursor?: string | undefined;
}

/**
 * Prisma arguments for cursor pagination: one extra row tells us whether there is a next page.
 * Combine with a stable `orderBy` that ends with `id`.
 */
export const cursorArgs = ({ limit, cursor }: ICursorQuery) => ({
  take: limit + 1,
  ...(cursor !== undefined && { cursor: { id: cursor }, skip: 1 }),
});

/** Splits the extra row off and builds the `meta.nextCursor` of the response. */
export const toPage = <TRow extends { id: string }>(
  rows: TRow[],
  limit: number,
): { rows: TRow[]; meta: ICursorMeta } => {
  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  return { rows: pageRows, meta: { nextCursor: hasMore ? (pageRows.at(-1)?.id ?? null) : null } };
};
