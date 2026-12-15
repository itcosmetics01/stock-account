export interface ISettingsView {
  businessId: string;
  name: string;
  /** Taka per €1, used as the default for new entries. */
  eurToBdt: number;
  lowStockThreshold: number;
}
