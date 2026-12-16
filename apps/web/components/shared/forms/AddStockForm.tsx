"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createPurchaseSchema,
  todayIsoDate,
  toMajorUnits,
  type ICreatePurchaseFormValues,
  type ICreatePurchaseInput,
  type IMeView,
  type IProductView,
  type IPurchaseView,
} from "@stock-sales/shared";
import { useRef, useState } from "react";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import DeleteButton from "@/components/shared/DeleteButton";
import FormField from "@/components/shared/forms/FormField";
import NewProductFields from "@/components/shared/forms/fields/NewProductFields";
import ProductPicker, {
  type INewProductDraft,
} from "@/components/shared/forms/fields/ProductPicker";
import ShipmentPicker from "@/components/shared/forms/fields/ShipmentPicker";
import AmountInput from "@/components/shared/inputs/AmountInput";
import QuantityStepper from "@/components/shared/inputs/QuantityStepper";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useCreatePurchase } from "@/service/purchases/createPurchase";
import { useDeletePurchase } from "@/service/purchases/deletePurchase";
import { useRestorePurchase } from "@/service/purchases/restorePurchase";
import { useUpdatePurchase } from "@/service/purchases/updatePurchase";
import { useCreateShipment } from "@/service/shipments/createShipment";
import { applyFormErrors } from "@/utils/formErrors";
import { findProductClash } from "@/utils/productSearch";
import { showUndoToast } from "@/utils/undoToast";

interface IAddStockFormProps {
  me: IMeView;
  /** Every product, to catch a new product's duplicate name or barcode before saving. */
  products: readonly IProductView[];
  /** Preselects the product (from its page or a scan). */
  productId?: string | undefined;
  /** An unknown scanned barcode: starts with a new product that has it. */
  barcode?: string | undefined;
  /** Edits this purchase instead of adding stock. */
  purchase?: IPurchaseView | undefined;
  onDone: () => void;
}

const toFormValues = ({
  me,
  productId,
  barcode,
  purchase,
}: Omit<IAddStockFormProps, "products" | "onDone">): ICreatePurchaseFormValues => {
  if (purchase) {
    return {
      productId: purchase.productId,
      newProduct: undefined,
      shipmentId: purchase.shipmentId,
      quantity: purchase.quantity,
      unitPriceEur:
        purchase.unitPriceEurCents === null ? null : toMajorUnits(purchase.unitPriceEurCents),
      eurToBdt: purchase.eurToBdt,
      shop: purchase.shop ?? "",
      purchasedOn: purchase.purchasedOn,
      notes: purchase.notes ?? "",
    };
  }
  return {
    productId: barcode ? undefined : productId,
    newProduct: barcode ? { name: "", barcode, category: "", sellPriceBdt: null } : undefined,
    shipmentId: null,
    quantity: 1,
    unitPriceEur: null,
    eurToBdt: me.business.eurToBdt,
    shop: "",
    purchasedOn: todayIsoDate(),
    notes: "",
  };
};

/** "Add stock" (a purchase), or editing one. */
export default function AddStockForm({
  me,
  products,
  productId,
  barcode,
  purchase,
  onDone,
}: IAddStockFormProps) {
  const form = useForm({
    resolver: zodResolver(createPurchaseSchema),
    defaultValues: toFormValues({ me, productId, barcode, purchase }),
  });
  const { control } = form;
  const isNewProduct = useWatch({ control, name: "newProduct" }) !== undefined;
  const [isNewShipment, setIsNewShipment] = useState(false);
  // A shipment created on an earlier attempt, so trying again doesn't create a second one.
  const createdShipmentId = useRef<string | null>(null);

  const createShipment = useCreateShipment();
  const createMutation = useCreatePurchase();
  const updateMutation = useUpdatePurchase();
  const deleteMutation = useDeletePurchase();
  const restoreMutation = useRestorePurchase();
  const isSaving = createShipment.isPending || createMutation.isPending || updateMutation.isPending;
  const isOwner = me.user.role === "OWNER";

  const startNewProduct = (draft: INewProductDraft) => {
    form.setValue("productId", undefined);
    form.setValue("newProduct", {
      name: draft.name,
      barcode: draft.barcode,
      category: "",
      sellPriceBdt: null,
    });
    form.clearErrors("productId");
  };

  const pickExistingProduct = () => {
    form.setValue("newProduct", undefined);
    form.clearErrors("newProduct");
  };

  const onSubmit = async (values: ICreatePurchaseInput) => {
    // Checked before anything is saved, so a clash can't leave an empty new shipment behind.
    const clash = values.newProduct && findProductClash(products, values.newProduct);
    if (clash) {
      form.setError(`newProduct.${clash.field}`, { message: clash.message }, { shouldFocus: true });
      return;
    }

    let shipmentId = values.shipmentId ?? null;
    if (isNewShipment) {
      if (createdShipmentId.current === null) {
        try {
          const created = await createShipment.mutateAsync({
            sentOn: values.purchasedOn,
            eurToBdt: values.eurToBdt,
          });
          createdShipmentId.current = created.data.id;
        } catch {
          return; // The error toast is already shown.
        }
      }
      shipmentId = createdShipmentId.current;
    }

    const onError = (error: unknown) => applyFormErrors(error, form);
    if (purchase) {
      const { newProduct: _newProduct, ...changes } = values;
      updateMutation.mutate(
        { id: purchase.id, input: { ...changes, shipmentId } },
        { onSuccess: onDone, onError },
      );
    } else {
      createMutation.mutate({ ...values, shipmentId }, { onSuccess: onDone, onError });
    }
  };

  const onDelete = () => {
    if (!purchase) return;
    deleteMutation.mutate(purchase.id, {
      onSuccess: ({ message }) => {
        onDone();
        showUndoToast(message, () => restoreMutation.mutate(purchase.id));
      },
    });
  };

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
        className="flex min-h-0 flex-1 flex-col"
      >
        <SheetBody>
          <FieldGroup>
            {isNewProduct ? (
              <NewProductFields onCancel={pickExistingProduct} />
            ) : (
              <FormField
                control={control}
                name="productId"
                label="Product"
                render={({ field, controlProps }) => (
                  <ProductPicker
                    value={field.value}
                    onSelect={(product) => field.onChange(product.id)}
                    onCreateNew={purchase ? undefined : startNewProduct}
                    controlProps={controlProps}
                  />
                )}
              />
            )}

            <FormField
              control={control}
              name="quantity"
              label="Quantity"
              render={({ field, controlProps }) => (
                <QuantityStepper
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  min={1}
                />
              )}
            />

            <FormField
              control={control}
              name="unitPriceEur"
              label="Price per item"
              description="Optional, but needed to work out cost and profit. You can add it later."
              render={({ field, controlProps }) => (
                <AmountInput
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  currency="EUR"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Not known yet"
                />
              )}
            />

            <FormField
              control={control}
              name="shipmentId"
              label="Shipment"
              description={
                isNewShipment
                  ? "It's created when you save. Add its costs later in Shipments."
                  : undefined
              }
              render={({ field, controlProps }) => (
                <ShipmentPicker
                  controlProps={controlProps}
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  isNewShipment={isNewShipment}
                  onNewShipmentChange={setIsNewShipment}
                />
              )}
            />

            <FormField
              control={control}
              name="eurToBdt"
              label="Rate"
              description="Taka per €1 for this purchase."
              render={({ field, controlProps }) => (
                <AmountInput
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  currency="BDT"
                  suffix="per €1"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                />
              )}
            />

            <FormField
              control={control}
              name="shop"
              label="Shop"
              render={({ field, controlProps }) => (
                <Input
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Optional"
                  autoComplete="off"
                />
              )}
            />

            <FormField
              control={control}
              name="purchasedOn"
              label="Date"
              render={({ field, controlProps }) => (
                <Input {...controlProps} {...field} value={field.value ?? ""} type="date" />
              )}
            />

            <FormField
              control={control}
              name="notes"
              label="Notes"
              render={({ field, controlProps }) => (
                <Textarea
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Optional"
                />
              )}
            />
          </FieldGroup>
        </SheetBody>
        <SheetFooter>
          <Button type="submit" size="lg" disabled={isSaving}>
            {isSaving ? <Spinner data-icon="inline-start" /> : null}
            {purchase ? "Save changes" : "Add stock"}
          </Button>
          {purchase && isOwner ? (
            <DeleteButton
              label="Delete purchase"
              onConfirm={onDelete}
              isPending={deleteMutation.isPending}
            />
          ) : null}
        </SheetFooter>
      </form>
    </FormProvider>
  );
}
