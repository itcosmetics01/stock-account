import type { FieldValues, Path, UseFormGetValues, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { isApiError } from "@/utils/apiClient";

/**
 * Puts the API's validation messages under the matching form fields ("quantity",
 * "newProduct.name"...) and focuses the first one. Messages for fields the form doesn't have are
 * shown as a toast. Use it as the `onError` of a form's mutation:
 *
 *   createSale.mutate(input, { onError: (error) => applyFormErrors(error, form) })
 */
export const applyFormErrors = <TFieldValues extends FieldValues>(
  error: unknown,
  form: { setError: UseFormSetError<TFieldValues>; getValues: UseFormGetValues<TFieldValues> },
): void => {
  if (!isApiError(error) || !error.hasFieldErrors) return;

  const values = form.getValues() as Record<string, unknown>;
  const otherMessages: string[] = [];
  let shouldFocus = true;

  for (const [path, message] of Object.entries(error.fields)) {
    const topLevelField = path.split(".")[0] ?? "";
    if (Object.hasOwn(values, topLevelField)) {
      form.setError(path as Path<TFieldValues>, { type: "server", message }, { shouldFocus });
      shouldFocus = false;
    } else {
      otherMessages.push(message);
    }
  }

  if (otherMessages.length > 0) toast.error(otherMessages.join(" "));
};
