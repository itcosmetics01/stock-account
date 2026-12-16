"use client";

import { TruckIcon } from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";
import ListSkeleton from "@/components/shared/ListSkeleton";
import PageHeader from "@/components/shared/PageHeader";
import QueryError from "@/components/shared/QueryError";
import { Button } from "@/components/ui/button";
import { useSheet } from "@/hooks/useSheet";
import { useShipments } from "@/service/shipments/getShipments";
import ShipmentRow from "./ShipmentRow";

/** Shipments from Italy, newest first. Their costs are shared over the goods they carry. */
export default function ShipmentsScreen() {
  const { openSheet } = useSheet();
  const shipmentsQuery = useShipments();
  const shipments = shipmentsQuery.data ?? [];

  const renderList = () => {
    if (shipmentsQuery.isPending) return <ListSkeleton />;
    if (shipmentsQuery.isError) {
      return (
        <QueryError error={shipmentsQuery.error} onRetry={() => void shipmentsQuery.refetch()} />
      );
    }
    if (shipments.length === 0) {
      return (
        <EmptyState
          icon={TruckIcon}
          title="No shipments yet"
          description="Create one when you send goods to Bangladesh, then pick it when you add stock."
          action={
            <Button size="lg" onClick={() => openSheet({ kind: "shipment" })}>
              <TruckIcon aria-hidden data-icon="inline-start" />+ Shipment
            </Button>
          }
        />
      );
    }
    return (
      <ul className="flex flex-col gap-2">
        {shipments.map((shipment) => (
          <li key={shipment.id}>
            <ShipmentRow
              shipment={shipment}
              onEdit={() => openSheet({ kind: "shipment", shipment })}
            />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <>
      <PageHeader
        title="Shipments"
        description="Shipping and customs are added to each item's cost, by value."
        action={<Button onClick={() => openSheet({ kind: "shipment" })}>+ Shipment</Button>}
      />
      {renderList()}
    </>
  );
}
