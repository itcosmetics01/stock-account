export interface IPurchaseView {
  id: string;
  productId: string;
  productName: string;
  shipmentId: string | null;
  shipmentCode: string | null;
  quantity: number;
  /** `null` = price not known yet. */
  unitPriceEurCents: number | null;
  totalEurCents: number | null;
  eurToBdt: number;
  shop: string | null;
  purchasedOn: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  /** Goods + shipping + customs for one item, whole poisha. `null` = price unknown. */
  landedUnitCostBdtPoisha: number | null;
  landedTotalBdtPoisha: number | null;
}
