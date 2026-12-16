"use client";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

interface ILoadMoreButtonProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
}

/** "Load more" under a long list. Pass the fields of a `useInfiniteQuery` result. */
export default function LoadMoreButton({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: ILoadMoreButtonProps) {
  if (!hasNextPage) return null;
  return (
    <Button
      variant="outline"
      className="mt-4 w-full"
      disabled={isFetchingNextPage}
      onClick={() => void fetchNextPage()}
    >
      {isFetchingNextPage ? <Spinner data-icon="inline-start" /> : null}
      {isFetchingNextPage ? "Loading…" : "Load more"}
    </Button>
  );
}
