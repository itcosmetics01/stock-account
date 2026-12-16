"use client";

import { Trash2Icon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/** How long the second tap is waited for. */
const CONFIRM_WINDOW_MS = 4_000;

interface IDeleteButtonProps {
  onConfirm: () => void;
  isPending?: boolean;
  label?: string;
  className?: string;
}

/**
 * Deletes on the second tap: the first tap turns it into "Tap again to delete". No confirm()
 * dialog; deletes can be undone from the toast instead.
 */
export default function DeleteButton({
  onConfirm,
  isPending = false,
  label = "Delete",
  className,
}: IDeleteButtonProps) {
  const [isArmed, setIsArmed] = useState(false);

  useEffect(() => {
    if (!isArmed) return;
    const timer = setTimeout(() => setIsArmed(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [isArmed]);

  return (
    <Button
      type="button"
      variant="destructive"
      className={cn(
        "w-full",
        isArmed && "bg-destructive text-background hover:bg-destructive/90",
        className,
      )}
      disabled={isPending}
      onClick={() => {
        if (isArmed) {
          setIsArmed(false);
          onConfirm();
        } else {
          setIsArmed(true);
        }
      }}
      onBlur={() => setIsArmed(false)}
    >
      {isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <Trash2Icon aria-hidden data-icon="inline-start" />
      )}
      <span aria-live="polite">{isArmed ? "Tap again to delete" : label}</span>
    </Button>
  );
}
