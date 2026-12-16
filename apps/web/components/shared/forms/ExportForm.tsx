"use client";

import { PERIOD_PRESET_LABELS, PERIOD_PRESETS, type IPeriodPreset } from "@stock-sales/shared";
import { DownloadIcon } from "lucide-react";
import { useId, useState } from "react";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toOptions } from "@/lib/utils";
import { useDownloadExport } from "@/service/export/downloadExport";

const PERIOD_OPTIONS = toOptions(PERIOD_PRESETS, PERIOD_PRESET_LABELS);

/** "Download Excel" (owner only): one workbook with every sheet. */
export default function ExportForm() {
  const [preset, setPreset] = useState<IPeriodPreset>("this_month");
  const labelId = useId();
  const downloadMutation = useDownloadExport();

  return (
    <>
      <SheetBody className="flex flex-col gap-3">
        <p id={labelId} className="text-base font-medium">
          Period
        </p>
        <ChoiceChips
          aria-labelledby={labelId}
          options={PERIOD_OPTIONS}
          value={preset}
          onChange={(next) => {
            if (next) setPreset(next);
          }}
        />
        <p className="text-base text-muted-foreground">
          Sales, purchases, shipments and expenses come from this period. Stock is as of today.
        </p>
      </SheetBody>
      <SheetFooter>
        <Button
          size="lg"
          disabled={downloadMutation.isPending}
          onClick={() => downloadMutation.mutate({ preset })}
        >
          {downloadMutation.isPending ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <DownloadIcon aria-hidden data-icon="inline-start" />
          )}
          Download Excel
        </Button>
      </SheetFooter>
    </>
  );
}
