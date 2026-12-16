"use client";

import { useId, type ReactNode } from "react";
import {
  Controller,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type UseControllerProps,
} from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

/** Spread these on the input so its label, hint and error are announced with it. */
export interface IControlProps {
  id: string;
  "aria-invalid": boolean;
  "aria-describedby": string | undefined;
  "aria-labelledby": string;
}

type IFormFieldProps<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
> = UseControllerProps<TFieldValues, TName, TTransformedValues> & {
  label: string;
  /** A hint under the field, e.g. "Needed to work out profit". */
  description?: ReactNode;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
  className?: string;
  render: (props: {
    field: ControllerRenderProps<TFieldValues, TName>;
    controlProps: IControlProps;
  }) => ReactNode;
};

/**
 * One labelled form field wired to React Hook Form, with its hint and error message:
 *
 *   <FormField control={form.control} name="shop" label="Shop"
 *     render={({ field, controlProps }) => <Input {...field} {...controlProps} />} />
 */
export default function FormField<
  TFieldValues extends FieldValues,
  TName extends FieldPath<TFieldValues>,
  TTransformedValues,
>({
  label,
  description,
  hideLabel,
  className,
  render,
  ...controllerProps
}: IFormFieldProps<TFieldValues, TName, TTransformedValues>) {
  const id = useId();
  const controlId = `${id}-control`;
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      {...controllerProps}
      render={({ field, fieldState }) => {
        const isInvalid = fieldState.invalid;
        const describedBy =
          [description ? descriptionId : null, isInvalid ? errorId : null]
            .filter(Boolean)
            .join(" ") || undefined;
        return (
          <Field data-invalid={isInvalid} className={className}>
            <FieldLabel
              id={labelId}
              htmlFor={controlId}
              className={hideLabel ? "sr-only" : "text-base"}
            >
              {label}
            </FieldLabel>
            {render({
              field,
              controlProps: {
                id: controlId,
                "aria-invalid": isInvalid,
                "aria-describedby": describedBy,
                "aria-labelledby": labelId,
              },
            })}
            {description ? (
              <FieldDescription id={descriptionId}>{description}</FieldDescription>
            ) : null}
            <FieldError id={errorId} errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
