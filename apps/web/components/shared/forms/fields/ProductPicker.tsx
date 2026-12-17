"use client";

import type { IProductView } from "@stock-sales/shared";
import { PlusIcon, ScanBarcodeIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import StockStatusBadge from "@/components/shared/badges/StockStatusBadge";
import type { IControlProps } from "@/components/shared/forms/FormField";
import SearchInput from "@/components/shared/inputs/SearchInput";
import ListSkeleton from "@/components/shared/ListSkeleton";
import QueryError from "@/components/shared/QueryError";
import BarcodeScanner from "@/components/shared/scanner/BarcodeScanner";
import { Button } from "@/components/ui/button";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { pluralize } from "@/lib/utils";
import { useProducts } from "@/service/products/getProducts";
import { formatMoneyText } from "@/utils/moneyText";
import { searchProducts } from "@/utils/productSearch";

/** How many matches to list before asking for a more precise search. */
const MAX_RESULTS = 8;

/** A typed query that is only digits and long enough is a barcode, not a name. */
const looksLikeBarcode = (text: string): boolean => /^\d{6,}$/.test(text.trim());

export interface INewProductDraft {
  name: string;
  barcode: string | null;
}

interface IProductPickerProps {
  /** The selected product id. */
  value: string | undefined;
  onSelect: (product: IProductView) => void;
  /** Offers "New product". Leave out where a new product makes no sense (Count). */
  onCreateNew?: (draft: INewProductDraft) => void;
  controlProps: IControlProps;
}

/** Picks a product by searching (name, barcode, category) or scanning. */
export default function ProductPicker({
  value,
  onSelect,
  onCreateNew,
  controlProps,
}: IProductPickerProps) {
  const productsQuery = useProducts();
  const { fromTaka } = useMoneyFormat();
  const [query, setQuery] = useState("");
  const [isChanging, setIsChanging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  const products = productsQuery.data ?? [];
  const selected = value ? products.find((product) => product.id === value) : undefined;

  const select = (product: IProductView) => {
    onSelect(product);
    setIsChanging(false);
    setQuery("");
  };

  const handleScan = (code: string) => {
    setIsScanning(false);
    const product = products.find((candidate) => candidate.barcode === code);
    if (product) select(product);
    else if (onCreateNew) onCreateNew({ name: "", barcode: code });
    else toast.error(`No product has the barcode ${code}`);
  };

  if (selected && !isChanging) {
    return (
      <div className="flex items-center gap-3 rounded-xl bg-card p-3 pl-4">
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg leading-tight font-semibold">{selected.name}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <span>{pluralize(selected.stats.inStock, "in stock", "in stock")}</span>
            {selected.sellPriceBdtPoisha !== null ? (
              <span>· sells for {formatMoneyText(fromTaka(selected.sellPriceBdtPoisha))}</span>
            ) : null}
            <StockStatusBadge status={selected.stats.stockStatus} />
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          id={controlProps.id}
          aria-describedby={controlProps["aria-describedby"]}
          aria-label={`Change product (${selected.name})`}
          onClick={() => setIsChanging(true)}
        >
          Change
        </Button>
      </div>
    );
  }

  const matches = searchProducts(products, { query });
  const shown = matches.slice(0, MAX_RESULTS);
  const trimmedQuery = query.trim();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <SearchInput
            {...controlProps}
            value={query}
            onChange={setQuery}
            label="Search products"
            placeholder="Name, barcode or category"
          />
        </div>
        <Button type="button" variant="secondary" size="icon" onClick={() => setIsScanning(true)}>
          <ScanBarcodeIcon aria-hidden className="size-5" />
          <span className="sr-only">Scan a barcode</span>
        </Button>
      </div>

      {productsQuery.isPending ? (
        <ListSkeleton rows={2} label="Loading products" />
      ) : productsQuery.isError ? (
        <QueryError error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
      ) : (
        <ul aria-label="Matching products" className="flex flex-col gap-1.5">
          {shown.map((product) => (
            <li key={product.id}>
              <button
                type="button"
                onClick={() => select(product)}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 py-2 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-medium">{product.name}</span>
                  {product.category ? (
                    <span className="block truncate text-sm text-muted-foreground">
                      {product.category}
                    </span>
                  ) : null}
                </span>
                <StockStatusBadge status={product.stats.stockStatus} />
                <span className="shrink-0 text-base font-semibold tabular-nums">
                  {product.stats.inStock}
                </span>
              </button>
            </li>
          ))}
          {matches.length > MAX_RESULTS ? (
            <li className="px-1 text-sm text-muted-foreground">
              {pluralize(matches.length - MAX_RESULTS, "more product")}: keep typing to narrow down.
            </li>
          ) : null}
          {matches.length === 0 && trimmedQuery !== "" ? (
            <li className="px-1 text-base text-muted-foreground">
              No product matches “{trimmedQuery}”.
            </li>
          ) : null}
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        {onCreateNew ? (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() =>
              onCreateNew(
                looksLikeBarcode(trimmedQuery)
                  ? { name: "", barcode: trimmedQuery }
                  : { name: trimmedQuery, barcode: null },
              )
            }
          >
            <PlusIcon aria-hidden data-icon="inline-start" />
            New product
          </Button>
        ) : null}
        {isChanging ? (
          <Button type="button" variant="ghost" onClick={() => setIsChanging(false)}>
            Keep {selected?.name ?? "the current product"}
          </Button>
        ) : null}
      </div>

      {isScanning ? (
        <BarcodeScanner onResult={handleScan} onClose={() => setIsScanning(false)} />
      ) : null}
    </div>
  );
}
