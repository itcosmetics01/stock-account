"use client";

import { SearchIcon, XIcon } from "lucide-react";
import type { ComponentProps } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";

interface ISearchInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type"> {
  value: string;
  onChange: (value: string) => void;
  /** Names the field for screen readers when there is no visible label. */
  label: string;
}

/** A search field with a clear button. */
export default function SearchInput({ value, onChange, label, ...inputProps }: ISearchInputProps) {
  return (
    <InputGroup>
      <InputGroupAddon>
        <SearchIcon aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        {...inputProps}
        type="search"
        enterKeyHint="search"
        className="[&::-webkit-search-cancel-button]:appearance-none"
        autoComplete="off"
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-sm"
            className="-mr-1.5 size-11"
            aria-label="Clear search"
            onClick={() => onChange("")}
          >
            <XIcon aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      ) : null}
    </InputGroup>
  );
}
