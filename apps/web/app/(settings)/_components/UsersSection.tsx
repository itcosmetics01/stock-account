"use client";

import { ROLE_LABELS, type IUserView } from "@stock-sales/shared";
import { ChevronRightIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import ListSkeleton from "@/components/shared/ListSkeleton";
import QueryError from "@/components/shared/QueryError";
import ResponsiveSheet from "@/components/shared/sheets/ResponsiveSheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useUsers } from "../_actions/getUsers";
import UserForm from "./UserForm";

interface IUserSheetState {
  isOpen: boolean;
  /** Bumped on every open, so the form starts fresh. */
  key: number;
  user?: IUserView | undefined;
}

/** Who can sign in, with Add person (owner only). */
export default function UsersSection({ currentUserId }: { currentUserId: string }) {
  const usersQuery = useUsers(true);
  const [sheet, setSheet] = useState<IUserSheetState>({ isOpen: false, key: 0 });

  const openSheet = (user?: IUserView) =>
    setSheet((previous) => ({ isOpen: true, key: previous.key + 1, user }));
  const closeSheet = () => setSheet((previous) => ({ ...previous, isOpen: false }));

  return (
    <section aria-labelledby="users-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id="users-heading" className="text-xl font-semibold">
          People
        </h2>
        <Button variant="outline" onClick={() => openSheet()}>
          <UserPlusIcon aria-hidden data-icon="inline-start" />
          Add person
        </Button>
      </div>

      {usersQuery.isPending ? (
        <ListSkeleton rows={2} label="Loading people" />
      ) : usersQuery.isError ? (
        <QueryError error={usersQuery.error} onRetry={() => void usersQuery.refetch()} />
      ) : (
        <ul className="divide-y overflow-hidden rounded-2xl border">
          {usersQuery.data.map((user) => (
            <li key={user.id}>
              <button
                type="button"
                onClick={() => openSheet(user)}
                className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-base font-semibold">
                    {user.name}
                    {user.id === currentUserId ? " (you)" : ""}
                  </span>
                  <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
                </span>
                <Badge
                  variant={user.role === "OWNER" ? "default" : "secondary"}
                  className="h-6 px-2.5 text-sm"
                >
                  {ROLE_LABELS[user.role]}
                </Badge>
                <ChevronRightIcon aria-hidden className="size-5 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ResponsiveSheet
        open={sheet.isOpen}
        onOpenChange={(open) => {
          if (!open) closeSheet();
        }}
        title={sheet.user ? sheet.user.name : "Add person"}
      >
        <UserForm
          key={sheet.key}
          user={sheet.user}
          currentUserId={currentUserId}
          onDone={closeSheet}
        />
      </ResponsiveSheet>
    </section>
  );
}
