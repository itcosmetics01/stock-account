"use client";

import type { IProductView } from "@stock-sales/shared";
import { ClipboardCheckIcon, PackagePlusIcon, PencilIcon, ShoppingCartIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";

/** Add stock · Sell · Count · Edit. */
export default function ProductActions({ product }: { product: IProductView }) {
  const { openSheet } = useSheet();
  const actions = [
    {
      label: "Add stock",
      icon: PackagePlusIcon,
      onClick: () => openSheet({ kind: "addStock", productId: product.id }),
    },
    {
      label: "Sell",
      icon: ShoppingCartIcon,
      onClick: () => openSheet({ kind: "sell", productId: product.id }),
    },
    {
      label: "Count",
      icon: ClipboardCheckIcon,
      onClick: () => openSheet({ kind: "count", productId: product.id }),
    },
    { label: "Edit", icon: PencilIcon, onClick: () => openSheet({ kind: "product", product }) },
  ];

  return (
    <div className="grid grid-cols-4 gap-2">
      {actions.map(({ label, icon: Icon, onClick }, index) => (
        <Button
          key={label}
          variant={index < 2 ? "default" : "secondary"}
          className="h-auto min-h-18 flex-col gap-1.5 rounded-xl py-3 text-[15px] [&_svg:not([class*='size-'])]:size-6"
          onClick={onClick}
        >
          <Icon aria-hidden />
          {label}
        </Button>
      ))}
    </div>
  );
}
