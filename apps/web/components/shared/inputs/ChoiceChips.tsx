"use client";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { IChoiceOption } from "@/lib/types";
import { cn } from "@/lib/utils";

interface IChoiceChipsProps<TValue extends string> {
  options: readonly IChoiceOption<TValue>[];
  value: TValue | null | undefined;
  onChange: (value: TValue | null) => void;
  /** Tapping the selected chip again clears the choice. */
  allowDeselect?: boolean;
  disabled?: boolean;
  className?: string;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/** A row of chips where one can be picked: Paid / Pending, bKash / Nagad, BDT / EUR... */
export default function ChoiceChips<TValue extends string>({
  options,
  value,
  onChange,
  allowDeselect = false,
  disabled,
  className,
  ...groupProps
}: IChoiceChipsProps<TValue>) {
  return (
    <ToggleGroup
      {...groupProps}
      value={value ? [value] : []}
      onValueChange={(groupValue) => {
        const next = groupValue[0] as TValue | undefined;
        if (next !== undefined) onChange(next);
        else if (allowDeselect) onChange(null);
      }}
      disabled={disabled}
      variant="outline"
      className={cn("flex w-full flex-wrap justify-start", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          className="rounded-full px-4 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:hover:bg-primary/90"
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
