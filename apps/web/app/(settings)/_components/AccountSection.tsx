"use client";

import { ROLE_LABELS, type IUserView } from "@stock-sales/shared";
import { LogOutIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { useLogout } from "@/service/session/logout";

/** Who is signed in, and Sign out. */
export default function AccountSection({ user }: { user: IUserView }) {
  const logoutMutation = useLogout();

  return (
    <section aria-labelledby="account-heading" className="flex flex-col gap-3">
      <h2 id="account-heading" className="text-xl font-semibold">
        Your account
      </h2>
      <div className="rounded-2xl border p-4">
        <p className="text-base font-semibold">{user.name}</p>
        <p className="text-sm text-muted-foreground">
          {user.email} · {ROLE_LABELS[user.role]}
        </p>
      </div>
      <Button
        variant="outline"
        size="lg"
        disabled={logoutMutation.isPending || logoutMutation.isSuccess}
        onClick={() => logoutMutation.mutate()}
      >
        {logoutMutation.isPending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <LogOutIcon aria-hidden data-icon="inline-start" />
        )}
        Sign out
      </Button>
    </section>
  );
}
