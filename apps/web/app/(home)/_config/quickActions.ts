import {
  ClipboardCheckIcon,
  PackagePlusIcon,
  ReceiptIcon,
  ShoppingCartIcon,
  SquarePlusIcon,
  TruckIcon,
  type LucideIcon,
} from "lucide-react";
import type { ISheet } from "@/lib/types";

export interface IQuickAction {
  label: string;
  icon: LucideIcon;
  sheet: ISheet;
}

/** The Home shortcuts, in the order of the spec: the four main ones, then + Shipment, + Expense. */
export const QUICK_ACTIONS: readonly IQuickAction[] = [
  { label: "Add stock", icon: PackagePlusIcon, sheet: { kind: "addStock" } },
  { label: "Sell", icon: ShoppingCartIcon, sheet: { kind: "sell" } },
  { label: "Count", icon: ClipboardCheckIcon, sheet: { kind: "count" } },
  { label: "New product", icon: SquarePlusIcon, sheet: { kind: "product" } },
  { label: "Shipment", icon: TruckIcon, sheet: { kind: "shipment" } },
  { label: "Expense", icon: ReceiptIcon, sheet: { kind: "expense" } },
];
