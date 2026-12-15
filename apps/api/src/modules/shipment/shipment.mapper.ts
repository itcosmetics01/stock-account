import {
  customsPer100EurBdtPoisha,
  type IShipmentAllocation,
  roundMinor,
  roundTo,
} from "@stock-sales/shared";
import type { Shipment } from "../../generated/prisma/client.js";
import { decimalToNumber, fromDbDate } from "../../utils/dbValues.js";
import type { IShipmentView } from "./shipment.interface.js";

export const toShipmentView = (
  shipment: Shipment,
  allocation: IShipmentAllocation | undefined,
  purchaseCount: number,
): IShipmentView => ({
  id: shipment.id,
  code: shipment.code,
  sentOn: fromDbDate(shipment.sentOn),
  method: shipment.method,
  status: shipment.status,
  shippingEurCents: shipment.shippingEurCents,
  customsBdtPoisha: shipment.customsBdtPoisha,
  eurToBdt: decimalToNumber(shipment.eurToBdt),
  notes: shipment.notes,
  createdAt: shipment.createdAt.toISOString(),
  updatedAt: shipment.updatedAt.toISOString(),
  goodsEurCents: allocation?.goodsEurCents ?? 0,
  shippingPercent: roundTo((allocation?.shippingShare ?? 0) * 100, 2),
  customsPer100EurBdtPoisha: allocation ? roundMinor(customsPer100EurBdtPoisha(allocation)) : 0,
  itemCount: allocation?.itemCount ?? 0,
  unpricedItemCount: allocation?.unpricedItemCount ?? 0,
  purchaseCount,
});
