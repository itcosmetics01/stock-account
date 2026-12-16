"use client";

import { ScanBarcodeIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import BarcodeScanner from "@/components/shared/scanner/BarcodeScanner";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { findProductByBarcode } from "@/service/products/findProductByBarcode";
import { errorMessageOf } from "@/utils/apiClient";

/**
 * The big yellow button. A known barcode opens the product (Add stock, Sell, Count); an unknown
 * one opens Add stock with a new product that has the barcode.
 */
export default function ScanButton() {
  const [isScanning, setIsScanning] = useState(false);
  const [isLooking, setIsLooking] = useState(false);
  const { openSheet } = useSheet();

  const handleCode = async (code: string) => {
    setIsScanning(false);
    setIsLooking(true);
    try {
      const product = await findProductByBarcode(code);
      openSheet(
        product ? { kind: "productQuickView", product } : { kind: "addStock", barcode: code },
      );
    } catch (error) {
      toast.error(errorMessageOf(error));
    } finally {
      setIsLooking(false);
    }
  };

  return (
    <>
      <Button
        className="h-24 w-full gap-3 rounded-2xl bg-scan text-2xl font-bold text-scan-foreground shadow-sm hover:bg-scan/90 [&_svg:not([class*='size-'])]:size-8"
        disabled={isLooking}
        onClick={() => setIsScanning(true)}
      >
        <ScanBarcodeIcon aria-hidden />
        {isLooking ? "Looking it up…" : "Scan barcode"}
      </Button>
      {isScanning ? (
        <BarcodeScanner
          onResult={(code) => void handleCode(code)}
          onClose={() => setIsScanning(false)}
        />
      ) : null}
    </>
  );
}
