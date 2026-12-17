"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type ILoginInput } from "@stock-sales/shared";
import { CircleAlertIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import FormField from "@/components/shared/forms/FormField";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { errorMessageOf } from "@/utils/apiClient";
import { applyFormErrors } from "@/utils/formErrors";
import { useLogin } from "../_actions/login";
import { safeNextPath } from "../_utils/safeNextPath";

/** Email and password. There is no sign-up: owners add people in Settings. */
export default function LoginForm() {
  const nextPath = safeNextPath(useSearchParams().get("next"));
  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const loginMutation = useLogin();

  const onSubmit = (values: ILoginInput) =>
    loginMutation.mutate(values, {
      // A full page load, so the app starts with the new session's data.
      onSuccess: () => window.location.replace(new URL(nextPath, window.location.origin)),
      onError: (error) => applyFormErrors(error, form),
    });

  // method="post": if Sign in is tapped before React has started (a slow phone), the browser
  // sends the form itself. A GET would put the email and password in the address bar, the
  // history and the server's log. A POST to /login just shows the form again.
  return (
    <form noValidate method="post" onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}>
      <FieldGroup>
        <FormField
          control={form.control}
          name="email"
          label="Email"
          render={({ field, controlProps }) => (
            <Input
              {...controlProps}
              {...field}
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        />
        <FormField
          control={form.control}
          name="password"
          label="Password"
          render={({ field, controlProps }) => (
            <Input {...controlProps} {...field} type="password" autoComplete="current-password" />
          )}
        />
        {loginMutation.isError ? (
          <Alert variant="destructive" className="p-3">
            <CircleAlertIcon aria-hidden />
            <AlertTitle className="text-base">{errorMessageOf(loginMutation.error)}</AlertTitle>
          </Alert>
        ) : null}
        <Button
          type="submit"
          size="lg"
          disabled={loginMutation.isPending || loginMutation.isSuccess}
        >
          {loginMutation.isPending || loginMutation.isSuccess ? (
            <Spinner data-icon="inline-start" />
          ) : null}
          Sign in
        </Button>
      </FieldGroup>
    </form>
  );
}
