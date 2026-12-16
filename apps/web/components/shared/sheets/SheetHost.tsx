"use client";

import type { IMeView, IProductView } from "@stock-sales/shared";
import type { ReactNode } from "react";
import AddStockForm from "@/components/shared/forms/AddStockForm";
import CountForm from "@/components/shared/forms/CountForm";
import ExpenseForm from "@/components/shared/forms/ExpenseForm";
import ExportForm from "@/components/shared/forms/ExportForm";
import ProductForm from "@/components/shared/forms/ProductForm";
import SellForm from "@/components/shared/forms/SellForm";
import ShipmentForm from "@/components/shared/forms/ShipmentForm";
import ListSkeleton from "@/components/shared/ListSkeleton";
import ProductQuickView from "@/components/shared/ProductQuickView";
import AddToHomeScreenSteps from "@/components/shared/pwa/AddToHomeScreenSteps";
import QueryError from "@/components/shared/QueryError";
import ResponsiveSheet, { SheetBody } from "@/components/shared/sheets/ResponsiveSheet";
import { useSheet } from "@/hooks/useSheet";
import type { ISheet } from "@/lib/types";
import { useProducts } from "@/service/products/getProducts";
import { useMe } from "@/service/session/getMe";

/** What a sheet's content gets: the signed-in user's settings and, if asked for, the products. */
interface ISheetData {
  me: IMeView;
  products: readonly IProductView[];
}

interface ISheetView {
  title: string;
  /** Wait for the product list first (pickers, prefilled prices). */
  needsProducts?: boolean;
  render: (data: ISheetData, onDone: () => void) => ReactNode;
}

/** The title and content of each kind of sheet. Add new sheets here and in `ISheet`. */
const describeSheet = (sheet: ISheet): ISheetView => {
  switch (sheet.kind) {
    case "addStock":
      return {
        title: sheet.purchase ? "Edit purchase" : "Add stock",
        needsProducts: true,
        render: ({ me, products }, onDone) => (
          <AddStockForm
            me={me}
            products={products}
            productId={sheet.productId}
            barcode={sheet.barcode}
            purchase={sheet.purchase}
            onDone={onDone}
          />
        ),
      };
    case "sell":
      return {
        title: sheet.sale ? "Edit sale" : "Sell",
        needsProducts: true,
        render: ({ me, products }, onDone) => (
          <SellForm
            me={me}
            products={products}
            productId={sheet.productId}
            sale={sheet.sale}
            onDone={onDone}
          />
        ),
      };
    case "count":
      return {
        title: "Count stock",
        needsProducts: true,
        render: ({ products }, onDone) => (
          <CountForm products={products} productId={sheet.productId} onDone={onDone} />
        ),
      };
    case "product":
      return {
        title: sheet.product ? "Edit product" : "New product",
        needsProducts: true,
        render: ({ me, products }, onDone) => (
          <ProductForm
            me={me}
            products={products}
            product={sheet.product}
            barcode={sheet.barcode}
            onDone={onDone}
          />
        ),
      };
    case "productQuickView":
      return {
        title: "Product",
        needsProducts: true,
        render: ({ products }) => (
          <ProductQuickView
            product={products.find((product) => product.id === sheet.product.id) ?? sheet.product}
          />
        ),
      };
    case "shipment":
      return {
        title: sheet.shipment ? `Shipment ${sheet.shipment.code}` : "New shipment",
        render: ({ me }, onDone) => (
          <ShipmentForm me={me} shipment={sheet.shipment} onDone={onDone} />
        ),
      };
    case "expense":
      return {
        title: sheet.expense ? "Edit expense" : "New expense",
        render: ({ me }, onDone) => <ExpenseForm me={me} expense={sheet.expense} onDone={onDone} />,
      };
    case "export":
      return { title: "Download Excel", render: () => <ExportForm /> };
    case "addToHomeScreen":
      return {
        title: "Add to Home Screen",
        render: (_data, onDone) => <AddToHomeScreenSteps onDone={onDone} />,
      };
  }
};

/** Shows a loading or error state until the data the sheet needs is there. */
function SheetDataGate({
  needsProducts,
  children,
}: {
  needsProducts: boolean;
  children: (data: ISheetData) => ReactNode;
}) {
  const meQuery = useMe();
  const productsQuery = useProducts();
  const failedQuery = [meQuery, ...(needsProducts ? [productsQuery] : [])].find(
    (query) => query.isError,
  );

  if (failedQuery) {
    return (
      <SheetBody>
        <QueryError error={failedQuery.error} onRetry={() => void failedQuery.refetch()} />
      </SheetBody>
    );
  }
  if (!meQuery.data || (needsProducts && !productsQuery.data)) {
    return (
      <SheetBody>
        <ListSkeleton rows={3} />
      </SheetBody>
    );
  }
  return children({ me: meQuery.data, products: productsQuery.data ?? [] });
}

/** Renders the sheet opened with `useSheet().openSheet(...)`. Mounted once, in `<Providers>`. */
export default function SheetHost() {
  const { sheet, sheetKey, isOpen, closeSheet, clearClosedSheet } = useSheet();
  const view = sheet ? describeSheet(sheet) : null;

  return (
    <ResponsiveSheet
      open={isOpen && view !== null}
      onOpenChange={(open) => {
        if (!open) closeSheet();
      }}
      onOpenChangeComplete={(open) => {
        if (!open) clearClosedSheet();
      }}
      title={view?.title ?? ""}
    >
      {view ? (
        // A new key for every opened sheet, so a form never keeps the last one's values.
        <SheetDataGate key={sheetKey} needsProducts={view.needsProducts ?? false}>
          {(data) => view.render(data, closeSheet)}
        </SheetDataGate>
      ) : null}
    </ResponsiveSheet>
  );
}
