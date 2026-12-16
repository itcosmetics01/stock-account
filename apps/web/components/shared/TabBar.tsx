"use client";

import { EllipsisIcon, HouseIcon, PackageIcon, ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { INavItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: HouseIcon },
  { href: "/stock", label: "Stock", icon: PackageIcon },
  { href: "/sales", label: "Sales", icon: ReceiptTextIcon },
  {
    href: "/more",
    label: "More",
    icon: EllipsisIcon,
    matches: ["/purchases", "/shipments", "/expenses", "/settings"],
  },
] as const satisfies readonly INavItem[];

const isUnder = (pathname: string, path: string): boolean =>
  pathname === path || pathname.startsWith(`${path}/`);

const isActive = (item: INavItem, pathname: string): boolean =>
  item.href === "/"
    ? pathname === "/"
    : isUnder(pathname, item.href) || (item.matches ?? []).some((path) => isUnder(pathname, path));

/** The bottom tab bar: Home · Stock · Sales · More. */
export default function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-backdrop-filter:bg-background/85"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-4">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item, pathname);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-0 h-1 w-10 rounded-b-full bg-foreground transition-opacity",
                    active ? "opacity-100" : "opacity-0",
                  )}
                />
                <Icon aria-hidden className="size-6" strokeWidth={active ? 2.4 : 1.8} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
