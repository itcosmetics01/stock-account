"use client";

import type { IProductView } from "@stock-sales/shared";
import { MinusIcon, PlusIcon } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import CameraView from "@/components/shared/scanner/CameraView";
import ScannerDialog from "@/components/shared/scanner/ScannerDialog";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useCameraScanner } from "@/hooks/useCameraScanner";
import { cn, pluralize } from "@/lib/utils";
import { useCountStockBatch } from "@/service/stock/countStockBatch";
import { createCodeCooldown } from "@/utils/scanner/createCodeCooldown";
import { primeScanSound, signalScanSuccess } from "@/utils/scanner/signalScanSuccess";

interface IStocktakeScannerProps {
  products: readonly IProductView[];
  onClose: () => void;
  /** After the counts are saved. */
  onApplied: () => void;
}

interface ITallyRow {
  productId: string;
  counted: number;
}

/** How long "Tap again to discard" waits for the second tap. */
const DISCARD_WINDOW_MS = 4_000;

/** Adds `change` to a product's count. A row that drops to 0 leaves the tally. */
const changeTally = (rows: ITallyRow[], productId: string, change: number): ITallyRow[] => {
  if (!rows.some((row) => row.productId === productId)) {
    return change > 0 ? [{ productId, counted: change }, ...rows] : rows;
  }
  return rows.flatMap((row) => {
    if (row.productId !== productId) return [row];
    const counted = row.counted + change;
    return counted > 0 ? [{ productId, counted }] : [];
  });
};

/**
 * Stocktake ("Scan to count"): scan items one after another without closing the camera. Each scan
 * adds one to that product, and "Apply counts" sets every counted product's stock at once.
 */
export default function StocktakeScanner({ products, onClose, onApplied }: IStocktakeScannerProps) {
  const [tally, setTally] = useState<ITallyRow[]>([]);
  const [lastScannedId, setLastScannedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [isDiscardArmed, setIsDiscardArmed] = useState(false);
  const [isCountable] = useState(() => createCodeCooldown());
  const countBatch = useCountStockBatch();

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );
  const productsByBarcode = useMemo(
    () =>
      new Map(
        products.flatMap((product): [string, IProductView][] =>
          product.barcode ? [[product.barcode, product]] : [],
        ),
      ),
    [products],
  );

  const handleCode = (code: string) => {
    if (!isCountable(code, Date.now())) return;
    const product = productsByBarcode.get(code);
    if (!product) {
      setNotice(`No product has the barcode ${code}. Add it with Add stock first.`);
      return;
    }
    signalScanSuccess();
    const counted = (tally.find((row) => row.productId === product.id)?.counted ?? 0) + 1;
    setTally((rows) => changeTally(rows, product.id, 1));
    setLastScannedId(product.id);
    setNotice(`${product.name}: ${counted}`);
  };

  const camera = useCameraScanner({
    enabled: !countBatch.isPending,
    continuous: true,
    onCode: handleCode,
  });

  useEffect(() => primeScanSound(), []);

  useEffect(() => {
    if (!isDiscardArmed) return;
    const timer = setTimeout(() => setIsDiscardArmed(false), DISCARD_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [isDiscardArmed]);

  // Closing with counts that aren't applied needs a second tap (no confirm() dialogs).
  const requestClose = () => {
    if (tally.length === 0 || isDiscardArmed) onClose();
    else setIsDiscardArmed(true);
  };

  const applyCounts = () =>
    countBatch.mutate(
      { items: tally.map(({ productId, counted }) => ({ productId, counted })) },
      { onSuccess: onApplied },
    );

  return (
    <ScannerDialog
      title="Scan to count"
      onRequestClose={requestClose}
      closeWarning={isDiscardArmed ? "Tap again to discard" : undefined}
    >
      <CameraView
        camera={camera}
        hint="Scan each item once"
        className="h-[38dvh] min-h-48 shrink-0"
      />
      <div className="flex min-h-0 flex-1 flex-col bg-background text-foreground">
        <p aria-live="polite" className="min-h-6 px-4 pt-3 text-base text-muted-foreground">
          {notice}
        </p>
        {tally.length === 0 ? (
          <p className="px-4 py-6 text-base">
            Scan an item to start. Each scan adds one, so scan every item on the shelf, one at a
            time.
          </p>
        ) : (
          <ul className="min-h-0 flex-1 divide-y overflow-y-auto px-4" aria-label="Counted so far">
            {tally.map(({ productId, counted }) => {
              const product = productsById.get(productId);
              const name = product?.name ?? "Unknown product";
              return (
                <li
                  key={productId}
                  className={cn(
                    "flex items-center gap-3 py-2",
                    productId === lastScannedId && "font-semibold",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base">{name}</p>
                    {product ? (
                      <p className="text-sm font-normal text-muted-foreground">
                        The app says {product.stats.inStock}
                      </p>
                    ) : null}
                  </div>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`One fewer ${name}`}
                    onClick={() => setTally((rows) => changeTally(rows, productId, -1))}
                  >
                    <MinusIcon aria-hidden />
                  </Button>
                  <span className="w-10 text-center text-2xl font-bold tabular-nums">
                    {counted}
                  </span>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={`One more ${name}`}
                    onClick={() => setTally((rows) => changeTally(rows, productId, 1))}
                  >
                    <PlusIcon aria-hidden />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-auto flex flex-col gap-1 border-t p-4">
          <Button
            size="lg"
            disabled={tally.length === 0 || countBatch.isPending}
            onClick={applyCounts}
          >
            {countBatch.isPending ? <Spinner data-icon="inline-start" /> : null}
            {tally.length === 0
              ? "Apply counts"
              : `Apply counts (${pluralize(tally.length, "product")})`}
          </Button>
          <p className="text-sm text-muted-foreground">
            Sets each product&apos;s stock to the number you counted.
          </p>
        </div>
      </div>
    </ScannerDialog>
  );
}
