import type { ICurrency, IExpenseType } from "../enums.js";

export interface IExpenseView {
  id: string;
  type: IExpenseType;
  /** Cents for EUR, poisha for BDT. */
  amountMinor: number;
  currency: ICurrency;
  eurToBdt: number | null;
  /** The amount in poisha (converted at the expense's own rate). */
  amountBdtPoisha: number;
  spentOn: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}
