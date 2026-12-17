"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/hooks/useTheme";

/** Above the bottom tab bar, so toasts (and their Undo buttons) stay within thumb reach. */
const BOTTOM_OFFSET = "calc(env(safe-area-inset-bottom) + 5rem)";

/**
 * Toasts are light or dark like the rest of the app (the theme chosen under More). Sonner
 * announces them in an aria-live region.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme();

  return (
    <Sonner
      theme={theme}
      position="bottom-center"
      offset={{ bottom: BOTTOM_OFFSET }}
      mobileOffset={{ bottom: BOTTOM_OFFSET }}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        // Sonner injects its own unlayered CSS, which beats Tailwind's layered utilities, hence the
        // `!`. Readable text, and an Undo button that is a full 44px touch target.
        classNames: {
          toast: "cn-toast text-base!",
          actionButton: "min-h-11 px-4! text-sm! font-semibold!",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
