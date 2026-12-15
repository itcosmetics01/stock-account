import type { IDeliveryStatus, IPaymentMethod, IPaymentStatus } from "../enums.js";

export interface ISaleView {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPriceBdtPoisha: number;
  /** quantity × unit price, whatever the status. */
  totalBdtPoisha: number;
  customerName: string | null;
  customerPhone: string | null;
  paymentStatus: IPaymentStatus;
  paymentMethod: IPaymentMethod | null;
  deliveryStatus: IDeliveryStatus;
  soldOn: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  /** 0 when returned. */
  revenueBdtPoisha: number;
  /** `null` when the product's cost is unknown. */
  cogsBdtPoisha: number | null;
  profitBdtPoisha: number | null;
}
