export interface IAdjustmentView {
  id: string;
  productId: string;
  productName: string;
  delta: number;
  reason: string;
  adjustedOn: string;
  createdAt: string;
}

export interface IStockCountResult {
  productId: string;
  counted: number;
  /** Stock before the count. */
  previousInStock: number;
  delta: number;
  /** `null` when the count matched and nothing was recorded. */
  adjustment: IAdjustmentView | null;
}
