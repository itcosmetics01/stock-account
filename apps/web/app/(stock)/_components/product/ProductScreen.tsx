"use client";

import { ChevronLeftIcon, SearchXIcon } from "lucide-react";
import Link from "next/link";
import StockStatusBadge from "@/components/shared/badges/StockStatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import QueryError from "@/components/shared/QueryError";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useProduct } from "@/service/products/getProduct";
import { isApiError } from "@/utils/apiClient";
import ProductActions from "./ProductActions";
import ProductHistory from "./ProductHistory";
import ProductStats from "./ProductStats";

/** One product: its stock in big type, its figures, actions and history. */
export default function ProductScreen({ productId }: { productId: string }) {
  const productQuery = useProduct(productId);
  const product = productQuery.data;

  const backLink = (
    <Link
      href="/stock"
      className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 mb-2 text-base")}
    >
      <ChevronLeftIcon aria-hidden data-icon="inline-start" />
      Stock
    </Link>
  );

  if (productQuery.isPending) {
    return (
      <>
        {backLink}
        <ListSkeleton rows={4} label="Loading the product" />
      </>
    );
  }

  if (productQuery.isError || !product) {
    const isMissing = isApiError(productQuery.error) && productQuery.error.code === "NOT_FOUND";
    return (
      <>
        {backLink}
        {isMissing ? (
          <EmptyState
            icon={SearchXIcon}
            title="This product doesn't exist"
            description="It may have been deleted. Find it in Stock instead."
          />
        ) : (
          <QueryError error={productQuery.error} onRetry={() => void productQuery.refetch()} />
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        {backLink}
        <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance">
          {product.name}
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          {[product.category, product.barcode].filter(Boolean).join(" · ") || "No category"}
          {product.archivedAt ? " · Archived" : ""}
        </p>
      </div>

      <div className="flex items-end justify-between gap-4 rounded-2xl bg-card p-5">
        <div>
          <p className="text-lg">In stock</p>
          <p className="text-7xl leading-none font-bold tracking-tight tabular-nums">
            {product.stats.inStock.toLocaleString("en-IN")}
          </p>
        </div>
        <StockStatusBadge status={product.stats.stockStatus} className="h-7 text-base" />
      </div>

      <ProductActions product={product} />
      <ProductStats product={product} />
      <ProductHistory history={product.history} />
    </div>
  );
}
