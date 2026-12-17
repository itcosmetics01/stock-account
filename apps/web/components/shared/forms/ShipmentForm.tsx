"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createShipmentSchema,
  SHIPMENT_METHOD_LABELS,
  SHIPMENT_METHODS,
  SHIPMENT_STATUS_LABELS,
  SHIPMENT_STATUSES,
  todayIsoDate,
  toMajorUnits,
  type ICreateShipmentFormValues,
  type ICreateShipmentInput,
  type IMeView,
  type IShipmentView,
} from "@stock-sales/shared";
import { useForm } from "react-hook-form";
import DeleteButton from "@/components/shared/DeleteButton";
import FormField from "@/components/shared/forms/FormField";
import AmountInput from "@/components/shared/inputs/AmountInput";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useMoneyFormat } from "@/hooks/useMoneyFormat";
import { pluralize, toOptions } from "@/lib/utils";
import { useCreateShipment } from "@/service/shipments/createShipment";
import { useDeleteShipment } from "@/service/shipments/deleteShipment";
import { useNextShipmentCode } from "@/service/shipments/getNextShipmentCode";
import { useRestoreShipment } from "@/service/shipments/restoreShipment";
import { useUpdateShipment } from "@/service/shipments/updateShipment";
import { applyFormErrors } from "@/utils/formErrors";
import { showUndoToast } from "@/utils/undoToast";

const METHOD_OPTIONS = toOptions(SHIPMENT_METHODS, SHIPMENT_METHOD_LABELS);
const STATUS_OPTIONS = toOptions(SHIPMENT_STATUSES, SHIPMENT_STATUS_LABELS);

interface IShipmentFormProps {
  me: IMeView;
  /** Edits this shipment instead of creating one. */
  shipment?: IShipmentView | undefined;
  onDone: () => void;
}

const toFormValues = (
  me: IMeView,
  shipment: IShipmentView | undefined,
): ICreateShipmentFormValues =>
  shipment
    ? {
        code: shipment.code,
        sentOn: shipment.sentOn,
        method: shipment.method,
        status: shipment.status,
        shippingEur: toMajorUnits(shipment.shippingEurCents),
        customsBdt: toMajorUnits(shipment.customsBdtPoisha),
        eurToBdt: shipment.eurToBdt,
        notes: shipment.notes ?? "",
      }
    : {
        code: undefined,
        sentOn: todayIsoDate(),
        method: "COURIER",
        status: "PREPARING",
        shippingEur: 0,
        customsBdt: 0,
        eurToBdt: me.business.eurToBdt,
        notes: "",
      };

/** What a shipment adds to each item's cost, in euros and taka at the shipment's own rate. */
function ShipmentFigures({ shipment }: { shipment: IShipmentView }) {
  const { fromEuros, fromTaka } = useMoneyFormat();
  const rate = shipment.eurToBdt;
  const figures = [
    { label: "Goods value", value: fromEuros(shipment.goodsEurCents, { rate }) },
    { label: "Shipping", value: { main: `${shipment.shippingPercent.toFixed(1)}%`, other: null } },
    { label: "Customs per €100", value: fromTaka(shipment.customsPer100EurBdtPoisha, { rate }) },
    { label: "Items", value: { main: shipment.itemCount.toLocaleString("en-IN"), other: null } },
  ];
  return (
    <div className="rounded-xl bg-card p-4">
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        {figures.map((figure) => (
          <div key={figure.label}>
            <dt className="text-sm text-muted-foreground">{figure.label}</dt>
            <dd className="text-xl font-semibold tabular-nums">{figure.value.main}</dd>
            {figure.value.other ? (
              <dd className="text-sm text-muted-foreground tabular-nums">{figure.value.other}</dd>
            ) : null}
          </div>
        ))}
      </dl>
      {shipment.unpricedItemCount > 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {pluralize(shipment.unpricedItemCount, "item has", "items have")} no price yet, so they
          don&apos;t share the shipping and customs.
        </p>
      ) : null}
    </div>
  );
}

/** "+ Shipment", or editing one: costs are shared over its purchases by goods value. */
export default function ShipmentForm({ me, shipment, onDone }: IShipmentFormProps) {
  const form = useForm({
    resolver: zodResolver(createShipmentSchema),
    defaultValues: toFormValues(me, shipment),
  });
  const { control } = form;
  const nextCode = useNextShipmentCode().data;

  const createMutation = useCreateShipment();
  const updateMutation = useUpdateShipment();
  const deleteMutation = useDeleteShipment();
  const restoreMutation = useRestoreShipment();
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isOwner = me.user.role === "OWNER";

  const onSubmit = (values: ICreateShipmentInput) => {
    const onError = (error: unknown) => applyFormErrors(error, form);
    if (shipment) {
      updateMutation.mutate({ id: shipment.id, input: values }, { onSuccess: onDone, onError });
    } else {
      createMutation.mutate(values, { onSuccess: onDone, onError });
    }
  };

  const onDelete = () => {
    if (!shipment) return;
    deleteMutation.mutate(shipment.id, {
      onSuccess: ({ message }) => {
        onDone();
        showUndoToast(message, () => restoreMutation.mutate(shipment.id));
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
          {shipment ? <ShipmentFigures shipment={shipment} /> : null}
          <FormField
            control={control}
            name="code"
            label="Code"
            description={shipment ? undefined : "Leave empty to use the next code."}
            render={({ field, controlProps }) => (
              <Input
                {...controlProps}
                name={field.name}
                ref={field.ref}
                value={field.value ?? ""}
                onChange={(event) =>
                  field.onChange(event.target.value === "" ? undefined : event.target.value)
                }
                onBlur={field.onBlur}
                placeholder={nextCode ?? "S1"}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
              />
            )}
          />
          <FormField
            control={control}
            name="sentOn"
            label="Sent on"
            render={({ field, controlProps }) => (
              <Input {...controlProps} {...field} value={field.value ?? ""} type="date" />
            )}
          />
          <FormField
            control={control}
            name="method"
            label="Sent by"
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={METHOD_OPTIONS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <FormField
            control={control}
            name="status"
            label="Status"
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={STATUS_OPTIONS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <FormField
            control={control}
            name="shippingEur"
            label="Shipping cost"
            description="Paid in Italy. Shared over the items by their value."
            render={({ field, controlProps }) => (
              <AmountInput
                {...controlProps}
                name={field.name}
                ref={field.ref}
                currency="EUR"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          <FormField
            control={control}
            name="customsBdt"
            label="Customs"
            description="Paid in Bangladesh. Shared over the items by their value."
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
            name="eurToBdt"
            label="Rate"
            description="Taka per €1 for the shipping cost."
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
                placeholder="Optional, e.g. tracking number"
              />
            )}
          />
        </FieldGroup>
      </SheetBody>
      <SheetFooter>
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? <Spinner data-icon="inline-start" /> : null}
          {shipment ? "Save changes" : "Create shipment"}
        </Button>
        {shipment && isOwner ? (
          <DeleteButton
            label="Delete shipment"
            onConfirm={onDelete}
            isPending={deleteMutation.isPending}
          />
        ) : null}
      </SheetFooter>
    </form>
  );
}
