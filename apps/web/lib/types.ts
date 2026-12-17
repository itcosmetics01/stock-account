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

/** How the page is drawn. */
export type ITheme = "light" | "dark";

/** The theme chosen under More: the phone's setting ("system"), or always light or dark. */
export type IThemePreference = "system" | ITheme;

/** Which currency comes first for amounts kept in taka, chosen under More. The other shows beside it. */
export type IDisplayCurrency = "BDT" | "EUR";

/** An amount ready to show in both currencies: `main` first, then `other` beside it. */
export interface IMoneyText {
  main: string;
  /** `null` when there's nothing to convert: an unknown amount, or no rate yet. */
  other: string | null;
}
