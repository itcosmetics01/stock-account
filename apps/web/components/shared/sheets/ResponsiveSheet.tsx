"use client";

import { XIcon } from "lucide-react";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerVirtualKeyboardProvider,
} from "@/components/ui/drawer";
import { DESKTOP_MEDIA_QUERY, useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";

interface IResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once the open or close animation has finished. */
  onOpenChangeComplete?: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}

/**
 * A bottom sheet on phones and a centred dialog on wider screens. Put a `<SheetBody>` and an
 * optional `<SheetFooter>` inside, so long forms scroll while the main button stays visible.
 */
export default function ResponsiveSheet({
  open,
  onOpenChange,
  onOpenChangeComplete,
  title,
  description,
  children,
}: IResponsiveSheetProps) {
  const isDesktop = useMediaQuery(DESKTOP_MEDIA_QUERY);
  const titleRef = useRef<HTMLHeadingElement>(null);

  if (isDesktop) {
    return (
      <Dialog
        open={open}
        onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
        onOpenChangeComplete={onOpenChangeComplete}
      >
        <DialogContent className="flex max-h-[calc(100dvh-4rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="shrink-0 px-5 pt-5 pb-1 pr-14">
            <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          {children}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
      onOpenChangeComplete={onOpenChangeComplete}
      showSwipeHandle
    >
      <DrawerVirtualKeyboardProvider>
        {/* Focus the title, not the first input, so the keyboard doesn't cover the sheet. */}
        <DrawerContent initialFocus={titleRef}>
          <DrawerHeader className="relative pt-2 pr-14 pb-1 text-left">
            <DrawerClose
              render={<Button variant="ghost" size="icon" className="absolute top-0 right-2" />}
            >
              <XIcon aria-hidden />
              <span className="sr-only">Close</span>
            </DrawerClose>
            <DrawerTitle
              ref={titleRef}
              tabIndex={-1}
              className="text-xl font-semibold outline-none"
            >
              {title}
            </DrawerTitle>
            {description ? <DrawerDescription>{description}</DrawerDescription> : null}
          </DrawerHeader>
          {children}
        </DrawerContent>
      </DrawerVirtualKeyboardProvider>
    </Drawer>
  );
}

/** The scrolling part of a sheet. */
export function SheetBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-3 pb-5", className)}
      {...props}
    />
  );
}

/** The part of a sheet that stays at the bottom: the main button, and Delete when editing. */
export function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col gap-2 border-t bg-popover px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        className,
      )}
      {...props}
    />
  );
}
