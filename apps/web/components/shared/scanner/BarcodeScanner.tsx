"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { KeyboardIcon, XIcon } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface IBarcodeScannerProps {
  /** Called once with the code that was read or typed. */
  onResult: (code: string) => void;
  onClose: () => void;
  title?: string;
}

/**
 * The full-screen scanner. Render it only while scanning:
 *
 *   {isScanning && <BarcodeScanner onResult={handleCode} onClose={() => setIsScanning(false)} />}
 */
export default function BarcodeScanner({
  onResult,
  onClose,
  title = "Scan barcode",
}: IBarcodeScannerProps) {
  const [typedCode, setTypedCode] = useState("");
  const inputId = useId();

  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup className="fixed inset-0 z-60 flex flex-col bg-background pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] outline-none">
          <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
            <DialogPrimitive.Title className="text-xl font-semibold">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close render={<Button variant="ghost" size="icon" />}>
              <XIcon aria-hidden />
              <span className="sr-only">Close scanner</span>
            </DialogPrimitive.Close>
          </div>
          <form
            className="mx-auto flex w-full max-w-md flex-1 flex-col gap-3 p-5"
            onSubmit={(event) => {
              event.preventDefault();
              const code = typedCode.trim();
              if (code) onResult(code);
            }}
          >
            <label htmlFor={inputId} className="flex items-center gap-2 text-base font-medium">
              <KeyboardIcon aria-hidden className="size-5" />
              Type the number under the barcode
            </label>
            <Input
              id={inputId}
              value={typedCode}
              onChange={(event) => setTypedCode(event.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
              className="h-14 text-xl tracking-wider"
            />
            <Button type="submit" size="lg" disabled={typedCode.trim() === ""}>
              Use this barcode
            </Button>
          </form>
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
