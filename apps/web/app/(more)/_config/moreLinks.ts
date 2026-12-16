import { PackagePlusIcon, ReceiptIcon, SettingsIcon, TruckIcon } from "lucide-react";
import type { INavItem } from "@/lib/types";

export interface IMoreLink extends INavItem {
  description: string;
}

/** The screens behind the More tab. */
export const MORE_LINKS = [
  {
    href: "/purchases",
    label: "Purchases",
    description: "Everything you bought",
    icon: PackagePlusIcon,
  },
  { href: "/shipments", label: "Shipments", description: "Shipping and customs", icon: TruckIcon },
  {
    href: "/expenses",
    label: "Expenses",
    description: "Ads, packaging, delivery",
    icon: ReceiptIcon,
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Rate, people, sign out",
    icon: SettingsIcon,
  },
] as const satisfies readonly IMoreLink[];
