/**
 * Types shared by more than one module of the web app. API request and response types come from
 * `@stock-sales/shared`; module-private types live in the module.
 */
import type {
  IExpenseView,
  IProductView,
  IPurchaseView,
  ISaleView,
  IShipmentView,
} from "@stock-sales/shared";
import type { LucideIcon } from "lucide-react";
import type { Route } from "next";

/**
 * The bottom sheets any screen can open with `useSheet().openSheet(...)`. A record in a sheet
 * means "edit it"; without one the sheet creates something new.
 */
export type ISheet =
  | { kind: "addStock"; productId?: string; barcode?: string; purchase?: IPurchaseView }
  | { kind: "sell"; productId?: string; sale?: ISaleView }
  | { kind: "count"; productId?: string }
  | { kind: "product"; product?: IProductView; barcode?: string }
  /** After scanning a known barcode. Shows the product's live figures once the list has them. */
  | { kind: "productQuickView"; product: IProductView }
  | { kind: "shipment"; shipment?: IShipmentView }
  | { kind: "expense"; expense?: IExpenseView }
  | { kind: "export" }
  /** Safari on iPhone and iPad: how to add the app to the Home Screen. */
  | { kind: "addToHomeScreen" };

export type ISheetKind = ISheet["kind"];

export interface INavItem {
  href: Route;
  label: string;
  icon: LucideIcon;
  /** Other paths that should highlight this item (More covers Purchases, Settings...). */
  matches?: readonly string[];
}

export interface IChoiceOption<TValue extends string> {
  value: TValue;
  label: string;
}
