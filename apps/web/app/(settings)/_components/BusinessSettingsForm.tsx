"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  updateSettingsSchema,
  type ISettingsView,
  type IUpdateSettingsInput,
} from "@stock-sales/shared";
import { useForm } from "react-hook-form";
import FormField from "@/components/shared/forms/FormField";
import AmountInput from "@/components/shared/inputs/AmountInput";
import QuantityStepper from "@/components/shared/inputs/QuantityStepper";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { applyFormErrors } from "@/utils/formErrors";
import { useUpdateSettings } from "../_actions/updateSettings";

/** The shop's name, the default rate and the low-stock threshold (owner only). */
export default function BusinessSettingsForm({ business }: { business: ISettingsView }) {
  const form = useForm({
    resolver: zodResolver(updateSettingsSchema),
    defaultValues: {
      name: business.name,
      eurToBdt: business.eurToBdt,
      lowStockThreshold: business.lowStockThreshold,
    },
  });
  const { control } = form;
  const updateMutation = useUpdateSettings();

  const onSubmit = (values: IUpdateSettingsInput) =>
    updateMutation.mutate(values, {
      onSuccess: () => form.reset(values),
      onError: (error) => applyFormErrors(error, form),
    });

  return (
    <form noValidate onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      <FieldGroup>
        <FormField
          control={control}
          name="name"
          label="Shop name"
          render={({ field, controlProps }) => (
            <Input
              {...controlProps}
              name={field.name}
              ref={field.ref}
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
              autoComplete="organization"
            />
          )}
        />
        <FormField
          control={control}
          name="eurToBdt"
          label="Exchange rate"
          description="Applies to new entries; past costs keep their own rate."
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
          name="lowStockThreshold"
          label="Low stock at"
          description="Products with this many or fewer items show as Low."
          render={({ field, controlProps }) => (
            <QuantityStepper
              {...controlProps}
              name={field.name}
              ref={field.ref}
              value={field.value ?? Number.NaN}
              onChange={field.onChange}
              onBlur={field.onBlur}
              min={0}
              max={1000}
              itemLabel="low-stock threshold"
            />
          )}
        />
        <Button
          type="submit"
          size="lg"
          disabled={updateMutation.isPending || !form.formState.isDirty}
        >
          {updateMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
          Save settings
        </Button>
      </FieldGroup>
    </form>
  );
}
