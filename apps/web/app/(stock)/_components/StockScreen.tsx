"use client";

import { PackageIcon, PackagePlusIcon, SearchXIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import SearchInput from "@/components/shared/inputs/SearchInput";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { pluralize } from "@/lib/utils";
import { useProducts } from "@/service/products/getProducts";
import { useMe } from "@/service/session/getMe";
import { searchProducts } from "@/utils/productSearch";
import ProductRow from "./ProductRow";

type IStockFilter = "all" | "low_or_out";

const FILTER_OPTIONS = [
  { value: "all", label: "All" },
  { value: "low_or_out", label: "Low or out" },
] as const;

/** Replaces the page's query string without a navigation (Next.js keeps useSearchParams in sync). */
const replaceSearchParams = (params: URLSearchParams) => {
  const queryString = params.toString();
  window.history.replaceState(null, "", queryString ? `?${queryString}` : window.location.pathname);
};

/** Every product with its stock, searchable by name, barcode or category. */
export default function StockScreen() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const filter: IStockFilter = searchParams.get("filter") === "low_or_out" ? "low_or_out" : "all";
  const [showArchived, setShowArchived] = useState(false);
  const { openSheet } = useSheet();
  const productsQuery = useProducts();
  const lowStockThreshold = useMe().data?.business.lowStockThreshold;

  const setParam = (name: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(name, value);
    else params.delete(name);
    replaceSearchParams(params);
  };

  const products = productsQuery.data ?? [];
  const lowOrOutOnly = filter === "low_or_out";
  const shown = searchProducts(products, { query, lowOrOutOnly });
  const archived = searchProducts(products, { query, lowOrOutOnly, includeArchived: true }).filter(
    (product) => product.archivedAt !== null,
  );

  const renderList = () => {
    if (productsQuery.isPending) return <ListSkeleton />;
    if (productsQuery.isError) {
      return (
        <QueryError error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
      );
    }
    if (products.length === 0) {
      return (
        <EmptyState
          icon={PackageIcon}
          title="No products yet"
          description="Add stock when you buy something, or create a product first."
          action={
            <Button size="lg" onClick={() => openSheet({ kind: "addStock" })}>
              <PackagePlusIcon aria-hidden data-icon="inline-start" />
              Add stock
            </Button>
          }
        />
      );
    }
    if (shown.length === 0 && archived.length === 0) {
      return query ? (
        <EmptyState
          icon={SearchXIcon}
          title={`Nothing matches “${query}”`}
          description="Try another name, barcode or category."
          action={
            <Button variant="outline" onClick={() => setParam("q", "")}>
              Clear search
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={PackageIcon}
          title="Nothing is low or out"
          description={
            lowStockThreshold === undefined
              ? "Products running low show up here."
              : `Products with ${lowStockThreshold} or fewer items show up here.`
          }
          action={
            <Button variant="outline" onClick={() => setParam("filter", "")}>
              Show all products
            </Button>
          }
        />
      );
    }
    return (
      <>
        <p className="mb-2 text-sm text-muted-foreground" aria-live="polite">
          {pluralize(shown.length, "product")}
        </p>
        <ul className="flex flex-col gap-2">
          {shown.map((product) => (
            <li key={product.id}>
              <ProductRow product={product} />
            </li>
          ))}
        </ul>
        {archived.length > 0 ? (
          <div className="mt-6">
            <Button variant="ghost" onClick={() => setShowArchived((value) => !value)}>
              {showArchived ? "Hide" : "Show"} {pluralize(archived.length, "archived product")}
            </Button>
            {showArchived ? (
              <ul className="mt-2 flex flex-col gap-2">
                {archived.map((product) => (
                  <li key={product.id}>
                    <ProductRow product={product} />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
      </>
    );
  };

  return (
    <>
      <PageHeader
        title="Stock"
        action={
          <Button variant="outline" onClick={() => openSheet({ kind: "product" })}>
            New product
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3">
        <SearchInput
          value={query}
          onChange={(value) => setParam("q", value)}
          label="Search products"
          placeholder="Name, barcode or category"
        />
        <ChoiceChips
          aria-label="Show"
          options={FILTER_OPTIONS}
          value={filter}
          onChange={(next) => setParam("filter", next === "low_or_out" ? next : "")}
        />
      </div>
      {renderList()}
    </>
  );
}
