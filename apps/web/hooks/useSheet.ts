import { createContext, use } from "react";
import type { ISheet } from "@/lib/types";

export interface ISheetContext {
  /** The sheet being shown, or closing. `null` once it has fully closed. */
  sheet: ISheet | null;
  /** Changes on every `openSheet`, so a reopened form starts fresh. */
  sheetKey: number;
  isOpen: boolean;
  /** Opens a sheet, replacing the current one (for example product → Sell). */
  openSheet: (sheet: ISheet) => void;
  closeSheet: () => void;
  /** Called by the sheet host once the closing animation has finished. */
  clearClosedSheet: () => void;
}

export const SheetContext = createContext<ISheetContext | null>(null);

/**
 * Opens the app-wide bottom sheets (forms, product details) from any screen:
 *
 *   const { openSheet } = useSheet();
 *   openSheet({ kind: "sell", productId });
 */
export const useSheet = (): ISheetContext => {
  const context = use(SheetContext);
  if (!context) throw new Error("useSheet() must be used inside <SheetProvider>.");
  return context;
};
