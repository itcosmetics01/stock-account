"use client";

import { PackagePlusIcon, SearchXIcon } from "lucide-react";
import { useState } from "react";
import SearchInput from "@/components/shared/inputs/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import LoadMoreButton from "@/components/shared/LoadMoreButton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useSheet } from "@/hooks/useSheet";
import { usePurchases } from "../_actions/getPurchases";
import PurchaseRow from "./PurchaseRow";

/** Everything bought, newest first. Tap a purchase to fix its price, shipment or quantity. */
export default function PurchasesScreen() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query.trim());
  const { openSheet } = useSheet();
  const purchasesQuery = usePurchases({ q: debouncedQuery });
  const purchases = purchasesQuery.data?.pages.flatMap((page) => page.data) ?? [];

  const renderList = () => {
    if (purchasesQuery.isPending) return <ListSkeleton />;
    if (purchasesQuery.isError) {
      return (
        <QueryError error={purchasesQuery.error} onRetry={() => void purchasesQuery.refetch()} />
      );
    }
    if (purchases.length === 0) {
      return debouncedQuery ? (
        <EmptyState
          icon={SearchXIcon}
          title={`No purchases match “${debouncedQuery}”`}
          description="Search by product or shop."
          action={
            <Button variant="outline" onClick={() => setQuery("")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={PackagePlusIcon}
          title="No purchases yet"
          description="Tap Add stock when you buy something in Italy."
          action={
            <Button size="lg" onClick={() => openSheet({ kind: "addStock" })}>
              <PackagePlusIcon aria-hidden data-icon="inline-start" />
              Add stock
            </Button>
          }
        />
      );
    }
    return (
      <>
        <ul className="flex flex-col gap-2" aria-busy={purchasesQuery.isPlaceholderData}>
          {purchases.map((purchase) => (
            <li key={purchase.id}>
              <PurchaseRow
                purchase={purchase}
                onEdit={() => openSheet({ kind: "addStock", purchase })}
              />
            </li>
          ))}
        </ul>
        <LoadMoreButton
          hasNextPage={purchasesQuery.hasNextPage}
          isFetchingNextPage={purchasesQuery.isFetchingNextPage}
          fetchNextPage={purchasesQuery.fetchNextPage}
        />
      </>
    );
  };

  return (
    <>
      <PageHeader
        title="Purchases"
        action={
          <Button onClick={() => openSheet({ kind: "addStock" })}>
            <PackagePlusIcon aria-hidden data-icon="inline-start" />
            Add stock
          </Button>
        }
      />
      <div className="mb-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Search purchases"
          placeholder="Product or shop"
        />
      </div>
      {renderList()}
    </>
  );
}
