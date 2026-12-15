import type {
  IExpenseView,
  IPeriod,
  IProductView,
  IPurchaseView,
  ISaleView,
  IShipmentView,
  ISummaryView,
} from "@stock-sales/shared";

export type { IPeriodQuery } from "@stock-sales/shared";

/** Everything the workbook shows, already computed and mapped to views. */
export interface IExportData {
  businessName: string;
  period: IPeriod;
  summary: ISummaryView;
  eurToBdt: number;
  products: IProductView[];
  sales: ISaleView[];
  purchases: IPurchaseView[];
  shipments: IShipmentView[];
  expenses: IExpenseView[];
}

export interface IExportFile {
  filename: string;
  buffer: Buffer;
}
