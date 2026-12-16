"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createSaleSchema,
  DELIVERY_STATUS_LABELS,
  DELIVERY_STATUSES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  PAYMENT_STATUS_LABELS,
  PAYMENT_STATUSES,
  todayIsoDate,
  toMajorUnits,
  type ICreateSaleFormValues,
  type ICreateSaleInput,
  type IMeView,
  type IProductView,
  type ISaleView,
} from "@stock-sales/shared";
import { TriangleAlertIcon } from "lucide-react";
import { FormProvider, useForm, useWatch, type DefaultValues } from "react-hook-form";
import DeleteButton from "@/components/shared/DeleteButton";
import FormField from "@/components/shared/forms/FormField";
import NewProductFields from "@/components/shared/forms/fields/NewProductFields";
import ProductPicker, {
  type INewProductDraft,
} from "@/components/shared/forms/fields/ProductPicker";
import AmountInput from "@/components/shared/inputs/AmountInput";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import QuantityStepper from "@/components/shared/inputs/QuantityStepper";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { pluralize, toOptions } from "@/lib/utils";
import { useCreateSale } from "@/service/sales/createSale";
import { useDeleteSale } from "@/service/sales/deleteSale";
import { useRestoreSale } from "@/service/sales/restoreSale";
import { useUpdateSale } from "@/service/sales/updateSale";
import { applyFormErrors } from "@/utils/formErrors";
import { findProductClash } from "@/utils/productSearch";
import { showUndoToast } from "@/utils/undoToast";

const PAYMENT_STATUS_OPTIONS = toOptions(PAYMENT_STATUSES, PAYMENT_STATUS_LABELS);
const PAYMENT_METHOD_OPTIONS = toOptions(PAYMENT_METHODS, PAYMENT_METHOD_LABELS);
const DELIVERY_STATUS_OPTIONS = toOptions(DELIVERY_STATUSES, DELIVERY_STATUS_LABELS);

interface ISellFormProps {
  me: IMeView;
  products: readonly IProductView[];
  /** Preselects the product and prefills its price. */
  productId?: string | undefined;
  /** Edits this sale instead of recording a new one. */
  sale?: ISaleView | undefined;
  onDone: () => void;
}

const priceOf = (product: IProductView | undefined): number | undefined =>
  product?.sellPriceBdtPoisha == null ? undefined : toMajorUnits(product.sellPriceBdtPoisha);

const toFormValues = ({
  products,
  productId,
  sale,
}: Pick<
  ISellFormProps,
  "products" | "productId" | "sale"
>): DefaultValues<ICreateSaleFormValues> => {
  if (sale) {
    return {
      productId: sale.productId,
      newProduct: undefined,
      quantity: sale.quantity,
      unitPriceBdt: toMajorUnits(sale.unitPriceBdtPoisha),
      customerName: sale.customerName ?? "",
      customerPhone: sale.customerPhone ?? "",
      paymentStatus: sale.paymentStatus,
      paymentMethod: sale.paymentMethod,
      deliveryStatus: sale.deliveryStatus,
      soldOn: sale.soldOn,
      notes: sale.notes ?? "",
    };
  }
  const product = products.find((candidate) => candidate.id === productId);
  return {
    productId: product?.id,
    newProduct: undefined,
    quantity: 1,
    unitPriceBdt: priceOf(product),
    customerName: "",
    customerPhone: "",
    paymentStatus: "PENDING",
    paymentMethod: null,
    deliveryStatus: "PENDING",
    soldOn: todayIsoDate(),
    notes: "",
  };
};

/** "Sell" (a sale), or editing one. */
export default function SellForm({ me, products, productId, sale, onDone }: ISellFormProps) {
  const form = useForm<ICreateSaleFormValues, unknown, ICreateSaleInput>({
    resolver: zodResolver(createSaleSchema),
    defaultValues: toFormValues({ products, productId, sale }),
  });
  const { control } = form;
  const [selectedProductId, quantity, newProduct] = useWatch({
    control,
    name: ["productId", "quantity", "newProduct"],
  });
  const isNewProduct = newProduct !== undefined;

  const createMutation = useCreateSale();
  const updateMutation = useUpdateSale();
  const deleteMutation = useDeleteSale();
  const restoreMutation = useRestoreSale();
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isOwner = me.user.role === "OWNER";

  // Selling more than is in stock is allowed (stock can be counted later), but worth a warning.
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const ownQuantity =
    sale && sale.productId === selectedProductId && sale.deliveryStatus !== "RETURNED"
      ? sale.quantity
      : 0;
  const available = selectedProduct
    ? Math.max(selectedProduct.stats.inStock + ownQuantity, 0)
    : null;
  const isOverStock = available !== null && Number.isFinite(quantity) && quantity > available;

  const startNewProduct = (draft: INewProductDraft) => {
    form.setValue("productId", undefined);
    form.setValue("newProduct", { name: draft.name, barcode: draft.barcode, category: "" });
    form.clearErrors("productId");
  };

  const pickExistingProduct = () => {
    form.setValue("newProduct", undefined);
    form.clearErrors("newProduct");
  };

  const onSubmit = (values: ICreateSaleInput) => {
    const clash = values.newProduct && findProductClash(products, values.newProduct);
    if (clash) {
      form.setError(`newProduct.${clash.field}`, { message: clash.message }, { shouldFocus: true });
      return;
    }

    const onError = (error: unknown) => applyFormErrors(error, form);
    if (sale) {
      const { newProduct: _newProduct, ...changes } = values;
      updateMutation.mutate({ id: sale.id, input: changes }, { onSuccess: onDone, onError });
      return;
    }
    // A product added while selling keeps the sale price as its selling price.
    const input = values.newProduct
      ? { ...values, newProduct: { ...values.newProduct, sellPriceBdt: values.unitPriceBdt } }
      : values;
    createMutation.mutate(input, { onSuccess: onDone, onError });
  };

  const onDelete = () => {
    if (!sale) return;
    deleteMutation.mutate(sale.id, {
      onSuccess: ({ message }) => {
        onDone();
        showUndoToast(message, () => restoreMutation.mutate(sale.id));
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
              <NewProductFields onCancel={pickExistingProduct} showSellPrice={false} />
            ) : (
              <FormField
                control={control}
                name="productId"
                label="Product"
                render={({ field, controlProps }) => (
                  <ProductPicker
                    value={field.value}
                    onSelect={(product) => {
                      field.onChange(product.id);
                      const price = priceOf(product);
                      if (price !== undefined) form.setValue("unitPriceBdt", price);
                    }}
                    onCreateNew={sale ? undefined : startNewProduct}
                    controlProps={controlProps}
                  />
                )}
              />
            )}

            <FormField
              control={control}
              name="quantity"
              label="Quantity"
              description={
                isOverStock ? (
                  <span className="flex items-start gap-1.5 text-warning">
                    <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                    You only have {pluralize(available ?? 0, "item")} in stock. You can still save
                    the sale.
                  </span>
                ) : undefined
              }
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
              name="unitPriceBdt"
              label="Price per item"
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

            <FormField
              control={control}
              name="customerName"
              label="Customer"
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
              name="customerPhone"
              label="Phone"
              render={({ field, controlProps }) => (
                <Input
                  {...controlProps}
                  name={field.name}
                  ref={field.ref}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  type="tel"
                  inputMode="tel"
                  placeholder="Optional, e.g. +880 1712-345678"
                  autoComplete="off"
                />
              )}
            />

            <FormField
              control={control}
              name="paymentStatus"
              label="Payment"
              render={({ field, controlProps }) => (
                <ChoiceChips
                  {...controlProps}
                  options={PAYMENT_STATUS_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />

            <FormField
              control={control}
              name="paymentMethod"
              label="Paid via"
              render={({ field, controlProps }) => (
                <ChoiceChips
                  {...controlProps}
                  options={PAYMENT_METHOD_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                  allowDeselect
                />
              )}
            />

            <FormField
              control={control}
              name="deliveryStatus"
              label="Delivery"
              render={({ field, controlProps }) => (
                <ChoiceChips
                  {...controlProps}
                  options={DELIVERY_STATUS_OPTIONS}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />

            <FormField
              control={control}
              name="soldOn"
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
            {sale ? "Save changes" : "Save sale"}
          </Button>
          {sale && isOwner ? (
            <DeleteButton
              label="Delete sale"
              onConfirm={onDelete}
              isPending={deleteMutation.isPending}
            />
          ) : null}
        </SheetFooter>
      </form>
    </FormProvider>
  );
}
