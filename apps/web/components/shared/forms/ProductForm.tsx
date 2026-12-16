"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createProductSchema,
  toMajorUnits,
  type ICreateProductFormValues,
  type ICreateProductInput,
  type IMeView,
  type IProductView,
} from "@stock-sales/shared";
import { ArchiveIcon, ArchiveRestoreIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import DeleteButton from "@/components/shared/DeleteButton";
import FormField from "@/components/shared/forms/FormField";
import AmountInput from "@/components/shared/inputs/AmountInput";
import BarcodeInput from "@/components/shared/inputs/BarcodeInput";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useArchiveProduct } from "@/service/products/archiveProduct";
import { useCreateProduct } from "@/service/products/createProduct";
import { useDeleteProduct } from "@/service/products/deleteProduct";
import { useUpdateProduct } from "@/service/products/updateProduct";
import { applyFormErrors } from "@/utils/formErrors";
import { findProductClash } from "@/utils/productSearch";
import { showUndoToast } from "@/utils/undoToast";

interface IProductFormProps {
  me: IMeView;
  products: readonly IProductView[];
  /** Edits this product instead of creating one. */
  product?: IProductView | undefined;
  /** Prefills the barcode (an unknown scanned code). */
  barcode?: string | undefined;
  onDone: () => void;
}

const toFormValues = (
  product: IProductView | undefined,
  barcode: string | undefined,
): ICreateProductFormValues => ({
  name: product?.name ?? "",
  barcode: product?.barcode ?? barcode ?? "",
  category: product?.category ?? "",
  sellPriceBdt:
    product?.sellPriceBdtPoisha == null ? null : toMajorUnits(product.sellPriceBdtPoisha),
  notes: product?.notes ?? "",
});

/** "New product", or editing one (with Archive, and Delete for owners). */
export default function ProductForm({ me, products, product, barcode, onDone }: IProductFormProps) {
  const form = useForm({
    resolver: zodResolver(createProductSchema),
    defaultValues: toFormValues(product, barcode),
  });
  const { control } = form;
  const categoryListId = useId();
  const categories = [...new Set(products.flatMap((item) => item.category ?? []))].sort((a, b) =>
    a.localeCompare(b),
  );
  const router = useRouter();
  const pathname = usePathname();

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const archiveMutation = useArchiveProduct();
  const deleteMutation = useDeleteProduct();
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isOwner = me.user.role === "OWNER";

  const onSubmit = (values: ICreateProductInput) => {
    const clash = findProductClash(products, values, product?.id);
    if (clash) {
      form.setError(clash.field, { message: clash.message }, { shouldFocus: true });
      return;
    }

    const onError = (error: unknown) => applyFormErrors(error, form);
    if (product)
      updateMutation.mutate({ id: product.id, input: values }, { onSuccess: onDone, onError });
    else createMutation.mutate(values, { onSuccess: onDone, onError });
  };

  const onArchiveToggle = () => {
    if (!product) return;
    const archived = product.archivedAt === null;
    archiveMutation.mutate(
      { id: product.id, archived },
      {
        onSuccess: () => {
          onDone();
          if (archived) {
            showUndoToast("Product archived", () =>
              archiveMutation.mutate({ id: product.id, archived: false }),
            );
          } else {
            toast.success("Product is back in your lists");
          }
        },
      },
    );
  };

  const onDelete = () => {
    if (!product) return;
    deleteMutation.mutate(product.id, {
      onSuccess: () => {
        onDone();
        if (pathname === `/stock/${product.id}`) router.replace("/stock");
      },
    });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SheetBody>
        <FieldGroup>
          <FormField
            control={control}
            name="name"
            label="Name"
            render={({ field, controlProps }) => (
              <Input {...controlProps} {...field} autoComplete="off" />
            )}
          />
          <FormField
            control={control}
            name="barcode"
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
          <FormField
            control={control}
            name="sellPriceBdt"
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
          <FormField
            control={control}
            name="category"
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
          {product ? "Save changes" : "Create product"}
        </Button>
        {product ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              disabled={archiveMutation.isPending}
              onClick={onArchiveToggle}
            >
              {product.archivedAt === null ? (
                <ArchiveIcon aria-hidden data-icon="inline-start" />
              ) : (
                <ArchiveRestoreIcon aria-hidden data-icon="inline-start" />
              )}
              {product.archivedAt === null ? "Archive" : "Bring back"}
            </Button>
            {isOwner ? (
              <DeleteButton
                label="Delete product"
                onConfirm={onDelete}
                isPending={deleteMutation.isPending}
              />
            ) : null}
          </div>
        ) : null}
      </SheetFooter>
    </form>
  );
}
