"use client";

import { ScanBarcodeIcon } from "lucide-react";
import { useState, type ComponentProps } from "react";
import BarcodeScanner from "@/components/shared/scanner/BarcodeScanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface IBarcodeInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type"> {
  value: string;
  onChange: (value: string) => void;
}

/** A barcode field with a Scan button next to it that fills it in. */
export default function BarcodeInput({ value, onChange, ...inputProps }: IBarcodeInputProps) {
  const [isScanning, setIsScanning] = useState(false);

  return (
    <div className="flex gap-2">
      <Input
        {...inputProps}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        className="flex-1"
      />
      <Button
        type="button"
        variant="secondary"
        size="icon"
        aria-label="Scan the barcode"
        onClick={() => setIsScanning(true)}
      >
        <ScanBarcodeIcon aria-hidden className="size-5" />
      </Button>
      {isScanning ? (
        <BarcodeScanner
          title="Scan the barcode"
          onResult={(code) => {
            setIsScanning(false);
            onChange(code);
          }}
          onClose={() => setIsScanning(false)}
        />
      ) : null}
    </div>
  );
}
