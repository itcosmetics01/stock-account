"use client";

import { PERIOD_PRESET_LABELS, PERIOD_PRESETS, type IPeriodPreset } from "@stock-sales/shared";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import { toOptions } from "@/lib/utils";

const PERIOD_OPTIONS = toOptions(PERIOD_PRESETS, PERIOD_PRESET_LABELS);

/** This month · Last month · This year · All time. */
export default function PeriodPicker({
  value,
  onChange,
  labelId,
}: {
  value: IPeriodPreset;
  onChange: (preset: IPeriodPreset) => void;
  /** The id of the heading that names the chips. */
  labelId: string;
}) {
  return (
    <ChoiceChips
      aria-labelledby={labelId}
      options={PERIOD_OPTIONS}
      value={value}
      onChange={(next) => {
        if (next) onChange(next);
      }}
    />
  );
}
