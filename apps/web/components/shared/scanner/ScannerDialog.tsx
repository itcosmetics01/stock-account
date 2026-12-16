"use client";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

interface IScannerDialogProps {
  title: string;
  /** The close button, Escape and the back gesture all ask to close: the scanner decides. */
  onRequestClose: () => void;
  /** Shown next to the close button when closing needs a second tap ("Tap again to discard"). */
  closeWarning?: string | undefined;
  children: ReactNode;
}

/** The scanners' full-screen frame: a dark camera screen with a title and a close button. */
export default function ScannerDialog({
  title,
  onRequestClose,
  closeWarning,
  children,
}: IScannerDialogProps) {
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) onRequestClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Popup className="fixed inset-0 z-60 flex flex-col bg-neutral-950 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-white outline-none">
          <div className="flex min-h-14 items-center justify-between gap-2 px-4">
            <DialogPrimitive.Title className="text-xl font-semibold">{title}</DialogPrimitive.Title>
            <Button
              variant="ghost"
              size={closeWarning ? "default" : "icon"}
              className={
                closeWarning
                  ? "bg-destructive text-white hover:bg-destructive/90 hover:text-white"
                  : "text-white hover:bg-white/15 hover:text-white"
              }
              onClick={onRequestClose}
            >
              <XIcon aria-hidden />
              {closeWarning ?? <span className="sr-only">Close scanner</span>}
            </Button>
          </div>
          {children}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
