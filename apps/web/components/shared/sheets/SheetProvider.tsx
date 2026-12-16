"use client";

import { usePathname } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { SheetContext, type ISheetContext } from "@/hooks/useSheet";
import type { ISheet } from "@/lib/types";

interface ISheetState {
  sheet: ISheet | null;
  sheetKey: number;
  isOpen: boolean;
  /** The page the sheet was opened on. */
  openedOn: string | null;
}

const INITIAL_STATE: ISheetState = { sheet: null, sheetKey: 0, isOpen: false, openedOn: null };

/** Holds the one bottom sheet the app shows at a time. `<SheetHost />` renders it. */
export default function SheetProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [state, setState] = useState<ISheetState>(INITIAL_STATE);

  const openSheet = useCallback(
    (sheet: ISheet) =>
      setState((previous) => ({
        sheet,
        sheetKey: previous.sheetKey + 1,
        isOpen: true,
        openedOn: pathname,
      })),
    [pathname],
  );

  const closeSheet = useCallback(
    () => setState((previous) => ({ ...previous, isOpen: false })),
    [],
  );

  // A sheet belongs to the page it was opened on: following a link from it, or going back,
  // closes it.
  const isOpen = state.isOpen && state.openedOn === pathname;

  const clearClosedSheet = useCallback(
    () =>
      setState((previous) =>
        previous.isOpen && previous.openedOn === pathname
          ? previous
          : { ...previous, sheet: null, isOpen: false },
      ),
    [pathname],
  );

  const value = useMemo<ISheetContext>(
    () => ({
      sheet: state.sheet,
      sheetKey: state.sheetKey,
      isOpen,
      openSheet,
      closeSheet,
      clearClosedSheet,
    }),
    [state.sheet, state.sheetKey, isOpen, openSheet, closeSheet, clearClosedSheet],
  );

  return <SheetContext value={value}>{children}</SheetContext>;
}
