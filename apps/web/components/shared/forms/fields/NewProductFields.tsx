"use client";

import type { newProductSchema } from "@stock-sales/shared";
import { useId } from "react";
import { useFormContext } from "react-hook-form";
import type { z } from "zod";
import FormField from "@/components/shared/forms/FormField";
import AmountInput from "@/components/shared/inputs/AmountInput";
import BarcodeInput from "@/components/shared/inputs/BarcodeInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProducts } from "@/service/products/getProducts";

export type INewProductFormValues = z.input<typeof newProductSchema>;

/** Any form that can create a product inline: Add stock and Sell. */
interface INewProductHost {
  newProduct?: INewProductFormValues | undefined;
}

interface INewProductFieldsProps {
  /** Goes back to picking an existing product. */
  onCancel: () => void;
  /** Sell hides it: the sale price becomes the product's selling price. */
  showSellPrice?: boolean;
}

/** The inline "New product" fields. Render inside the form's `<FormProvider>`. */
export default function NewProductFields({
  onCancel,
  showSellPrice = true,
}: INewProductFieldsProps) {
  const { control } = useFormContext<INewProductHost>();
  const categoryListId = useId();
  const categories = [
    ...new Set((useProducts().data ?? []).flatMap((product) => product.category ?? [])),
  ].sort((a, b) => a.localeCompare(b));

  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border p-4">
      <legend className="px-1 text-base font-semibold">New product</legend>
      <FormField
        control={control}
        name="newProduct.name"
        label="Name"
        render={({ field, controlProps }) => (
          <Input
            {...controlProps}
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
            autoComplete="off"
          />
        )}
      />
      <FormField
        control={control}
        name="newProduct.barcode"
        label="Barcode"
        description="Optional. Lets you find it by scanning."
        render={({ field, controlProps }) => (
          <BarcodeInput
            {...controlProps}
            name={field.name}
            ref={field.ref}
            value={field.value ?? ""}
            onChange={field.onChange}
            onBlur={field.onBlur}
          />
        )}
      />
      {showSellPrice ? (
        <FormField
          control={control}
          name="newProduct.sellPriceBdt"
          label="Selling price"
          description="Optional. Prefills the price when you sell it."
          render={({ field, controlProps }) => (
            <AmountInput
              {...controlProps}
              name={field.name}
              ref={field.ref}
              currency="BDT"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      ) : null}
      <FormField
        control={control}
        name="newProduct.category"
        label="Category"
        description="Optional, e.g. Coffee or Cosmetics."
        render={({ field, controlProps }) => (
          <>
            <Input
              {...controlProps}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              list={categoryListId}
              autoComplete="off"
            />
            <datalist id={categoryListId}>
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </>
        )}
      />
      <Button type="button" variant="ghost" className="self-start" onClick={onCancel}>
        Pick an existing product instead
      </Button>
    </fieldset>
  );
}
