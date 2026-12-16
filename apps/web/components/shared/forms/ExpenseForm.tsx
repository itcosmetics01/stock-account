"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createExpenseSchema,
  CURRENCIES,
  EXPENSE_TYPE_LABELS,
  EXPENSE_TYPES,
  todayIsoDate,
  toMajorUnits,
  type ICreateExpenseFormValues,
  type ICreateExpenseInput,
  type ICurrency,
  type IExpenseView,
  type IMeView,
} from "@stock-sales/shared";
import { useForm, useWatch } from "react-hook-form";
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
import { toOptions } from "@/lib/utils";
import { useCreateExpense } from "@/service/expenses/createExpense";
import { useDeleteExpense } from "@/service/expenses/deleteExpense";
import { useRestoreExpense } from "@/service/expenses/restoreExpense";
import { useUpdateExpense } from "@/service/expenses/updateExpense";
import { applyFormErrors } from "@/utils/formErrors";
import { showUndoToast } from "@/utils/undoToast";

const TYPE_OPTIONS = toOptions(EXPENSE_TYPES, EXPENSE_TYPE_LABELS);
const CURRENCY_OPTIONS = toOptions(CURRENCIES, { BDT: "৳ BDT", EUR: "€ EUR" } satisfies Record<
  ICurrency,
  string
>);

interface IExpenseFormProps {
  me: IMeView;
  /** Edits this expense instead of adding one. */
  expense?: IExpenseView | undefined;
  onDone: () => void;
}

const toFormValues = (me: IMeView, expense: IExpenseView | undefined): ICreateExpenseFormValues =>
  expense
    ? {
        type: expense.type,
        amount: toMajorUnits(expense.amountMinor),
        currency: expense.currency,
        eurToBdt:
          expense.currency === "EUR" ? (expense.eurToBdt ?? me.business.eurToBdt) : undefined,
        spentOn: expense.spentOn,
        notes: expense.notes ?? "",
      }
    : {
        type: "FACEBOOK_ADS",
        amount: Number.NaN,
        currency: "BDT",
        eurToBdt: undefined,
        spentOn: todayIsoDate(),
        notes: "",
      };

/** "+ Expense" (ads, packaging, local delivery...), or editing one. */
export default function ExpenseForm({ me, expense, onDone }: IExpenseFormProps) {
  const form = useForm({
    resolver: zodResolver(createExpenseSchema),
    defaultValues: toFormValues(me, expense),
  });
  const { control } = form;
  const currency = useWatch({ control, name: "currency" }) ?? "BDT";

  const createMutation = useCreateExpense();
  const updateMutation = useUpdateExpense();
  const deleteMutation = useDeleteExpense();
  const restoreMutation = useRestoreExpense();
  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isOwner = me.user.role === "OWNER";

  const onCurrencyChange = (next: ICurrency) => {
    form.setValue("currency", next);
    // The rate only applies to euros: prefill it, or drop it so a hidden field can't block saving.
    form.setValue("eurToBdt", next === "EUR" ? me.business.eurToBdt : undefined);
    form.clearErrors("eurToBdt");
  };

  const onSubmit = (values: ICreateExpenseInput) => {
    const onError = (error: unknown) => applyFormErrors(error, form);
    if (expense) {
      updateMutation.mutate({ id: expense.id, input: values }, { onSuccess: onDone, onError });
    } else {
      createMutation.mutate(values, { onSuccess: onDone, onError });
    }
  };

  const onDelete = () => {
    if (!expense) return;
    deleteMutation.mutate(expense.id, {
      onSuccess: ({ message }) => {
        onDone();
        showUndoToast(message, () => restoreMutation.mutate(expense.id));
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
            name="type"
            label="What for"
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={TYPE_OPTIONS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <FormField
            control={control}
            name="currency"
            label="Currency"
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={CURRENCY_OPTIONS}
                value={field.value}
                onChange={(next) => {
                  if (next) onCurrencyChange(next);
                }}
              />
            )}
          />
          <FormField
            control={control}
            name="amount"
            label="Amount"
            render={({ field, controlProps }) => (
              <AmountInput
                {...controlProps}
                name={field.name}
                ref={field.ref}
                currency={currency}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
            )}
          />
          {currency === "EUR" ? (
            <FormField
              control={control}
              name="eurToBdt"
              label="Rate"
              description="Taka per €1 for this expense."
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
          ) : null}
          <FormField
            control={control}
            name="spentOn"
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
          {expense ? "Save changes" : "Save expense"}
        </Button>
        {expense && isOwner ? (
          <DeleteButton
            label="Delete expense"
            onConfirm={onDelete}
            isPending={deleteMutation.isPending}
          />
        ) : null}
      </SheetFooter>
    </form>
  );
}
