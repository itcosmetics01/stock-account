import type { IShipmentMethod, IShipmentStatus } from "../enums.js";

export interface IShipmentView {
  id: string;
  code: string;
  sentOn: string;
  method: IShipmentMethod;
  status: IShipmentStatus;
  shippingEurCents: number;
  customsBdtPoisha: number;
  eurToBdt: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  /** Σ quantity × unit price of its priced purchases. */
  goodsEurCents: number;
  /** Shipping as a % of the goods value, e.g. 14.58. */
  shippingPercent: number;
  /** Customs per €100 of goods, in whole poisha. */
  customsPer100EurBdtPoisha: number;
  itemCount: number;
  unpricedItemCount: number;
  purchaseCount: number;
}
