"use client";

import { useState, type ComponentProps } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { formatAmountText, isSameAmount, parseAmountText } from "@/utils/amountText";

const SYMBOLS = { EUR: "€", BDT: "৳" } as const;

interface IAmountInputProps extends Omit<
  ComponentProps<"input">,
  "value" | "onChange" | "type" | "inputMode"
> {
  value: number | null | undefined;
  /** `null` when the field is empty, `NaN` when the text isn't a number. */
  onChange: (value: number | null) => void;
  /** Shows € or ৳ in front of the number. */
  currency?: keyof typeof SYMBOLS;
  /** Text after the number, e.g. "per €1". */
  suffix?: string;
}

/**
 * A money or rate field with a decimal keypad. It keeps what the person typed ("6,5") while the
 * form gets the number (6.5).
 */
export default function AmountInput({
  value,
  onChange,
  currency,
  suffix,
  ...inputProps
}: IAmountInputProps) {
  const [text, setText] = useState(() => formatAmountText(value));
  // When the form changes the value itself (a prefilled price, a reset), show the new value.
  const displayText = isSameAmount(parseAmountText(text), value) ? text : formatAmountText(value);

  return (
    <InputGroup>
      {currency ? (
        <InputGroupAddon>
          <InputGroupText className="text-base text-foreground">{SYMBOLS[currency]}</InputGroupText>
        </InputGroupAddon>
      ) : null}
      <InputGroupInput
        {...inputProps}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={displayText}
        onChange={(event) => {
          setText(event.target.value);
          onChange(parseAmountText(event.target.value));
        }}
      />
      {suffix ? (
        <InputGroupAddon align="inline-end">
          <InputGroupText>{suffix}</InputGroupText>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}
