"use client";

import { ReceiptTextIcon, SearchXIcon, ShoppingCartIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import SearchInput from "@/components/shared/inputs/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import LoadMoreButton from "@/components/shared/LoadMoreButton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useSheet } from "@/hooks/useSheet";
import { useSales } from "../_actions/getSales";
import { useUpdateSaleStatus } from "../_actions/updateSaleStatus";
import {
  parseSaleFilter,
  SALE_FILTER_EMPTY_STATES,
  SALE_FILTER_OPTIONS,
} from "../_config/saleFilters";
import SaleRow from "./SaleRow";

/** Replaces the page's query string without a navigation (Next.js keeps useSearchParams in sync). */
const replaceSearchParams = (params: URLSearchParams) => {
  const queryString = params.toString();
  window.history.replaceState(null, "", queryString ? `?${queryString}` : window.location.pathname);
};

/** Every sale, newest first, with All / Unpaid / To deliver and a search. */
export default function SalesScreen() {
  const searchParams = useSearchParams();
  const filter = parseSaleFilter(searchParams.get("filter"));
  const query = searchParams.get("q") ?? "";
  const debouncedQuery = useDebouncedValue(query.trim());
  const { openSheet } = useSheet();
  const salesQuery = useSales({ filter, q: debouncedQuery });
  const statusMutation = useUpdateSaleStatus();

  const setParam = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && !(name === "filter" && value === "all")) params.set(name, value);
    else params.delete(name);
    replaceSearchParams(params);
  };

  const sales = salesQuery.data?.pages.flatMap((page) => page.data) ?? [];

  const renderList = () => {
    if (salesQuery.isPending) return <ListSkeleton />;
    if (salesQuery.isError) {
      return <QueryError error={salesQuery.error} onRetry={() => void salesQuery.refetch()} />;
    }
    if (sales.length === 0) {
      if (debouncedQuery) {
        return (
          <EmptyState
            icon={SearchXIcon}
            title={`No sales match “${debouncedQuery}”`}
            description="Search by customer name, phone or product."
            action={
              <Button variant="outline" onClick={() => setParam("q", "")}>
                Clear search
              </Button>
            }
          />
        );
      }
      const emptyState = SALE_FILTER_EMPTY_STATES[filter];
      return (
        <EmptyState
          icon={ReceiptTextIcon}
          title={emptyState.title}
          description={emptyState.description}
          action={
            filter === "all" ? (
              <Button size="lg" onClick={() => openSheet({ kind: "sell" })}>
                <ShoppingCartIcon aria-hidden data-icon="inline-start" />
                Sell
              </Button>
            ) : undefined
          }
        />
      );
    }
    return (
      <>
        <ul className="flex flex-col gap-2" aria-busy={salesQuery.isPlaceholderData}>
          {sales.map((sale) => (
            <li key={sale.id}>
              <SaleRow
                sale={sale}
                onEdit={() => openSheet({ kind: "sell", sale })}
                onMarkPaid={() => statusMutation.mutate({ sale, input: { paymentStatus: "PAID" } })}
              />
            </li>
          ))}
        </ul>
        <LoadMoreButton
          hasNextPage={salesQuery.hasNextPage}
          isFetchingNextPage={salesQuery.isFetchingNextPage}
          fetchNextPage={salesQuery.fetchNextPage}
        />
      </>
    );
  };

  return (
    <>
      <PageHeader
        title="Sales"
        action={
          <Button onClick={() => openSheet({ kind: "sell" })}>
            <ShoppingCartIcon aria-hidden data-icon="inline-start" />
            Sell
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3">
        <ChoiceChips
          aria-label="Show"
          options={SALE_FILTER_OPTIONS}
          value={filter}
          onChange={(next) => setParam("filter", next ?? "all")}
        />
        <SearchInput
          value={query}
          onChange={(value) => setParam("q", value)}
          label="Search sales"
          placeholder="Customer, phone or product"
        />
      </div>
      {renderList()}
    </>
  );
}
