"use client";

import type { IProductView } from "@stock-sales/shared";
import {
  ArrowRightIcon,
  ClipboardCheckIcon,
  PackagePlusIcon,
  ShoppingCartIcon,
} from "lucide-react";
import Link from "next/link";
import StockStatusBadge from "@/components/shared/badges/StockStatusBadge";
import { SheetBody } from "@/components/shared/sheets/ResponsiveSheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { useSheet } from "@/hooks/useSheet";
import { cn } from "@/lib/utils";

/** A product found by scanning: its stock and the next step (Add stock, Sell, Count). */
export default function ProductQuickView({ product }: { product: IProductView }) {
  const { openSheet } = useSheet();
  const { fromTaka } = useMoneyFormat();
  const { stats } = product;

  const figures = [
    { label: "Cost each", value: fromTaka(stats.avgCostBdtPoisha) },
    { label: "Sells for", value: fromTaka(product.sellPriceBdtPoisha) },
    { label: "Profit each", value: fromTaka(stats.marginBdtPoisha) },
  ];

  return (
    <SheetBody className="flex flex-col gap-5">
      <div>
        <p className="text-2xl leading-tight font-bold">{product.name}</p>
        <p className="mt-1 text-base text-muted-foreground">
          {[product.category, product.barcode].filter(Boolean).join(" · ") || "No category"}
        </p>
      </div>

      <div className="flex items-end justify-between gap-4 rounded-2xl bg-card p-5">
        <div>
          <p className="text-base text-muted-foreground">In stock</p>
          <p className="text-6xl leading-none font-bold tabular-nums">{stats.inStock}</p>
        </div>
        <StockStatusBadge status={stats.stockStatus} />
      </div>

      <dl className="grid grid-cols-3 gap-3">
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-sm text-muted-foreground">{figure.label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{figure.value.main}</dd>
            {figure.value.other ? (
              <dd className="text-sm text-muted-foreground tabular-nums">{figure.value.other}</dd>
            ) : null}
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-3 gap-2">
        <Button
          size="lg"
          className="h-auto flex-col py-3"
          onClick={() => openSheet({ kind: "addStock", productId: product.id })}
        >
          <PackagePlusIcon aria-hidden />
          Add stock
        </Button>
        <Button
          size="lg"
          className="h-auto flex-col py-3"
          onClick={() => openSheet({ kind: "sell", productId: product.id })}
        >
          <ShoppingCartIcon aria-hidden />
          Sell
        </Button>
        <Button
          size="lg"
          variant="secondary"
          className="h-auto flex-col py-3"
          onClick={() => openSheet({ kind: "count", productId: product.id })}
        >
          <ClipboardCheckIcon aria-hidden />
          Count
        </Button>
      </div>

      <Link
        href={`/stock/${product.id}`}
        className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}
      >
        Open product page
        <ArrowRightIcon aria-hidden data-icon="inline-end" />
      </Link>
    </SheetBody>
  );
}
