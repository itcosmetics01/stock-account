"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { stockCountSchema, type IProductView, type IStockCountInput } from "@stock-sales/shared";
import { ScanBarcodeIcon } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import FormField from "@/components/shared/forms/FormField";
import ProductPicker from "@/components/shared/forms/fields/ProductPicker";
import QuantityStepper from "@/components/shared/inputs/QuantityStepper";
import StocktakeScanner from "@/components/shared/scanner/StocktakeScanner";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { formatSignedCount } from "@/lib/utils";
import { useCountStock } from "@/service/stock/countStock";
import { applyFormErrors } from "@/utils/formErrors";

/** The API's count schema, with a clearer message when no product is picked yet. */
const countFormSchema = stockCountSchema.extend({
  productId: z.uuid({ error: "Pick a product" }),
});

interface ICountFormProps {
  products: readonly IProductView[];
  /** Preselects the product. */
  productId?: string | undefined;
  onDone: () => void;
}

/** "Count": set the stock to what is really on the shelf. */
export default function CountForm({ products, productId, onDone }: ICountFormProps) {
  const initialProduct = products.find((product) => product.id === productId);
  const form = useForm({
    resolver: zodResolver(countFormSchema),
    defaultValues: {
      productId: initialProduct?.id ?? "",
      counted: initialProduct ? Math.max(initialProduct.stats.inStock, 0) : Number.NaN,
    },
  });
  const { control } = form;
  const [selectedProductId, counted] = useWatch({ control, name: ["productId", "counted"] });
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const difference =
    selectedProduct && Number.isFinite(counted) ? counted - selectedProduct.stats.inStock : null;

  const countMutation = useCountStock();
  const [isStocktaking, setIsStocktaking] = useState(false);

  const onSubmit = (values: IStockCountInput) =>
    countMutation.mutate(values, {
      onSuccess: onDone,
      onError: (error) => applyFormErrors(error, form),
    });

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SheetBody>
        <FieldGroup>
          <div className="flex flex-col gap-2 rounded-xl bg-card p-4">
            <p className="text-base">
              Counting a whole shelf? Scan every item and apply all the counts at once.
            </p>
            <Button type="button" variant="outline" onClick={() => setIsStocktaking(true)}>
              <ScanBarcodeIcon aria-hidden data-icon="inline-start" />
              Scan to count
            </Button>
          </div>

          <FormField
            control={control}
            name="productId"
            label="Product"
            render={({ field, controlProps }) => (
              <ProductPicker
                value={field.value || undefined}
                onSelect={(product) => {
                  field.onChange(product.id);
                  form.setValue("counted", Math.max(product.stats.inStock, 0));
                }}
                controlProps={controlProps}
              />
            )}
          />

          <FormField
            control={control}
            name="counted"
            label="You have"
            description={
              selectedProduct
                ? difference === null || difference === 0
                  ? `The app says ${selectedProduct.stats.inStock}. Change it to what you count.`
                  : `The app says ${selectedProduct.stats.inStock}: the stock changes by ${formatSignedCount(difference)}.`
                : "Pick a product first."
            }
            render={({ field, controlProps }) => (
              <QuantityStepper
                {...controlProps}
                name={field.name}
                ref={field.ref}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                min={0}
                itemLabel="count"
              />
            )}
          />
        </FieldGroup>
      </SheetBody>
      <SheetFooter>
        <Button type="submit" size="lg" disabled={countMutation.isPending}>
          {countMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
          Save count
        </Button>
      </SheetFooter>
      {isStocktaking ? (
        <StocktakeScanner
          products={products}
          onClose={() => setIsStocktaking(false)}
          onApplied={() => {
            setIsStocktaking(false);
            onDone();
          }}
        />
      ) : null}
    </form>
  );
}
