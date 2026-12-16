"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createUserSchema,
  ROLE_LABELS,
  ROLES,
  updateUserSchema,
  type ICreateUserInput,
  type IUpdateUserInput,
  type IUserView,
} from "@stock-sales/shared";
import { useForm } from "react-hook-form";
import DeleteButton from "@/components/shared/DeleteButton";
import FormField from "@/components/shared/forms/FormField";
import ChoiceChips from "@/components/shared/inputs/ChoiceChips";
import { SheetBody, SheetFooter } from "@/components/shared/sheets/ResponsiveSheet";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { toOptions } from "@/lib/utils";
import { applyFormErrors } from "@/utils/formErrors";
import { useCreateUser } from "../_actions/createUser";
import { useDeleteUser } from "../_actions/deleteUser";
import { useUpdateUser } from "../_actions/updateUser";

const ROLE_OPTIONS = toOptions(ROLES, ROLE_LABELS);
const ROLE_HINT =
  "Staff can add stock, sell and count. Only owners delete, export and change settings.";

/** Adds someone who can sign in. */
function NewUserForm({ onDone }: { onDone: () => void }) {
  const form = useForm({
    resolver: zodResolver(createUserSchema),
    defaultValues: { name: "", email: "", password: "", role: "STAFF" },
  });
  const { control } = form;
  const createMutation = useCreateUser();

  const onSubmit = (values: ICreateUserInput) =>
    createMutation.mutate(values, {
      onSuccess: onDone,
      onError: (error) => applyFormErrors(error, form),
    });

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
            name="email"
            label="Email"
            description="They sign in with it."
            render={({ field, controlProps }) => (
              <Input
                {...controlProps}
                {...field}
                type="email"
                inputMode="email"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
              />
            )}
          />
          <FormField
            control={control}
            name="password"
            label="Password"
            description="At least 8 characters. Share it with them in person."
            render={({ field, controlProps }) => (
              <Input {...controlProps} {...field} type="password" autoComplete="new-password" />
            )}
          />
          <FormField
            control={control}
            name="role"
            label="Role"
            description={ROLE_HINT}
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={ROLE_OPTIONS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
        </FieldGroup>
      </SheetBody>
      <SheetFooter>
        <Button type="submit" size="lg" disabled={createMutation.isPending}>
          {createMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
          Add person
        </Button>
      </SheetFooter>
    </form>
  );
}

/** Changes someone's name, role or password, or removes them. */
function EditUserForm({
  user,
  isSelf,
  onDone,
}: {
  user: IUserView;
  isSelf: boolean;
  onDone: () => void;
}) {
  const form = useForm({
    resolver: zodResolver(updateUserSchema),
    defaultValues: { name: user.name, role: user.role, password: undefined },
  });
  const { control } = form;
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const onSubmit = (values: IUpdateUserInput) =>
    updateMutation.mutate(
      { id: user.id, input: values },
      { onSuccess: onDone, onError: (error) => applyFormErrors(error, form) },
    );

  return (
    <form
      noValidate
      onSubmit={(event) => void form.handleSubmit(onSubmit)(event)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <SheetBody>
        <p className="mb-4 text-base text-muted-foreground">{user.email}</p>
        <FieldGroup>
          <FormField
            control={control}
            name="name"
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
            name="role"
            label="Role"
            description={ROLE_HINT}
            render={({ field, controlProps }) => (
              <ChoiceChips
                {...controlProps}
                options={ROLE_OPTIONS}
                value={field.value}
                onChange={field.onChange}
              />
            )}
          />
          <FormField
            control={control}
            name="password"
            label="New password"
            description="Leave empty to keep the current one."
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
                type="password"
                autoComplete="new-password"
              />
            )}
          />
        </FieldGroup>
      </SheetBody>
      <SheetFooter>
        <Button type="submit" size="lg" disabled={updateMutation.isPending}>
          {updateMutation.isPending ? <Spinner data-icon="inline-start" /> : null}
          Save changes
        </Button>
        {isSelf ? null : (
          <DeleteButton
            label="Remove access"
            onConfirm={() => deleteMutation.mutate(user.id, { onSuccess: onDone })}
            isPending={deleteMutation.isPending}
          />
        )}
      </SheetFooter>
    </form>
  );
}

/** Adds a person, or edits one when `user` is given. */
export default function UserForm({
  user,
  currentUserId,
  onDone,
}: {
  user?: IUserView | undefined;
  currentUserId: string;
  onDone: () => void;
}) {
  return user ? (
    <EditUserForm user={user} isSelf={user.id === currentUserId} onDone={onDone} />
  ) : (
    <NewUserForm onDone={onDone} />
  );
}
