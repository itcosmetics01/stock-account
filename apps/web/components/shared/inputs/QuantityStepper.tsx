"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface IQuantityStepperProps extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type" | "min" | "max"
> {
  /** `NaN` while the field is empty. */
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Names the − and + buttons for screen readers, e.g. "quantity". */
  itemLabel?: string;
}

/** A large whole-number field with − and + buttons. */
export default function QuantityStepper({
  value,
  onChange,
  min = 0,
  max = 100_000,
  itemLabel = "quantity",
  className,
  disabled,
  ...inputProps
}: IQuantityStepperProps) {
  const isEmpty = Number.isNaN(value);
  const step = (change: number) => {
    const current = isEmpty ? min : value;
    onChange(Math.min(max, Math.max(min, current + change)));
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button
        type="button"
        variant="secondary"
        size="icon-lg"
        aria-label={`Decrease ${itemLabel}`}
        disabled={disabled || (!isEmpty && value <= min)}
        onClick={() => step(-1)}
      >
        <MinusIcon aria-hidden />
      </Button>
      <Input
        {...inputProps}
        disabled={disabled}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        className="h-14 min-w-0 flex-1 text-center text-2xl font-semibold tabular-nums"
        value={isEmpty ? "" : String(value)}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(0, 6);
          onChange(digits === "" ? Number.NaN : Number(digits));
        }}
      />
      <Button
        type="button"
        variant="secondary"
        size="icon-lg"
        aria-label={`Increase ${itemLabel}`}
        disabled={disabled || (!isEmpty && value >= max)}
        onClick={() => step(1)}
      >
        <PlusIcon aria-hidden />
      </Button>
    </div>
  );
}
