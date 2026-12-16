"use client";

import { formatRate } from "@stock-sales/shared";
import { DownloadIcon } from "lucide-react";
import ListSkeleton from "@/components/shared/ListSkeleton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { useMe } from "@/service/session/getMe";
import AccountSection from "./AccountSection";
import BusinessSettingsForm from "./BusinessSettingsForm";
import UsersSection from "./UsersSection";

/** Owners change the shop's settings, people and export; everyone can sign out here. */
export default function SettingsScreen() {
  const meQuery = useMe();
  const { openSheet } = useSheet();

  if (meQuery.isPending) {
    return (
      <>
        <PageHeader title="Settings" />
        <ListSkeleton rows={3} />
      </>
    );
  }
  if (meQuery.isError) {
    return (
      <>
        <PageHeader title="Settings" />
        <QueryError error={meQuery.error} onRetry={() => void meQuery.refetch()} />
      </>
    );
  }

  const { user, business } = meQuery.data;
  const isOwner = user.role === "OWNER";

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Settings" className="mb-0" />

      <section aria-labelledby="business-heading" className="flex flex-col gap-3">
        <h2 id="business-heading" className="text-xl font-semibold">
          Shop
        </h2>
        {isOwner ? (
          <BusinessSettingsForm business={business} />
        ) : (
          <dl className="grid grid-cols-2 gap-4 rounded-2xl border p-4">
            <div>
              <dt className="text-sm text-muted-foreground">Exchange rate</dt>
              <dd className="text-xl font-semibold">{formatRate(business.eurToBdt)} per €1</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Low stock at</dt>
              <dd className="text-xl font-semibold">{business.lowStockThreshold}</dd>
            </div>
            <p className="col-span-2 text-sm text-muted-foreground">
              Only an owner can change these.
            </p>
          </dl>
        )}
      </section>

      {isOwner ? <UsersSection currentUserId={user.id} /> : null}

      {isOwner ? (
        <section aria-labelledby="export-heading" className="flex flex-col gap-3">
          <h2 id="export-heading" className="text-xl font-semibold">
            Export
          </h2>
          <Button variant="outline" size="lg" onClick={() => openSheet({ kind: "export" })}>
            <DownloadIcon aria-hidden data-icon="inline-start" />
            Download Excel
          </Button>
        </section>
      ) : null}

      <AccountSection user={user} />
    </div>
  );
}
