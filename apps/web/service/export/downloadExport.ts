import type { IPeriodQuery } from "@stock-sales/shared";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiClient } from "@/utils/apiClient";
import { saveFile } from "@/utils/saveFile";

/** The Excel workbook (owner only): stock now, plus sales, purchases, shipments and expenses of the period. */
export const downloadExport = (period: IPeriodQuery) =>
  apiClient.download("/export.xlsx", { query: period });

export const useDownloadExport = () =>
  useMutation({
    mutationFn: downloadExport,
    meta: { successToast: false },
    onSuccess: (file) => {
      saveFile(file);
      toast.success("Excel file downloaded");
    },
  });
