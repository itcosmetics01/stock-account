"use client";

import { formatShortDate, SHIPMENT_STATUS_LABELS } from "@stock-sales/shared";
import type { IControlProps } from "@/components/shared/forms/FormField";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useNextShipmentCode } from "@/service/shipments/getNextShipmentCode";
import { useShipments } from "@/service/shipments/getShipments";

/** The option that creates a shipment when the form is saved. */
const NEW_SHIPMENT = "__new__";

interface IShipmentPickerProps {
  value: string | null | undefined;
  onChange: (shipmentId: string | null) => void;
  /** "+ New shipment (S4)" is chosen: the form creates it before saving. */
  isNewShipment: boolean;
  onNewShipmentChange: (isNew: boolean) => void;
  onBlur?: () => void;
  controlProps: IControlProps;
}

/** Which shipment the goods travel in, with "+ New shipment (S{n})". */
export default function ShipmentPicker({
  value,
  onChange,
  isNewShipment,
  onNewShipmentChange,
  onBlur,
  controlProps,
}: IShipmentPickerProps) {
  const shipments = useShipments().data ?? [];
  const nextCode = useNextShipmentCode().data;

  return (
    <NativeSelect
      {...controlProps}
      className="w-full"
      value={isNewShipment ? NEW_SHIPMENT : (value ?? "")}
      onBlur={onBlur}
      onChange={(event) => {
        const selected = event.target.value;
        onNewShipmentChange(selected === NEW_SHIPMENT);
        onChange(selected === "" || selected === NEW_SHIPMENT ? null : selected);
      }}
    >
      <NativeSelectOption value="">No shipment</NativeSelectOption>
      <NativeSelectOption value={NEW_SHIPMENT}>
        + New shipment{nextCode ? ` (${nextCode})` : ""}
      </NativeSelectOption>
      {shipments.map((shipment) => (
        <NativeSelectOption key={shipment.id} value={shipment.id}>
          {shipment.code} · {formatShortDate(shipment.sentOn)} ·{" "}
          {SHIPMENT_STATUS_LABELS[shipment.status]}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
