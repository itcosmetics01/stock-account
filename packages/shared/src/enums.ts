/**
 * Domain enums shared by the API, the web app and the costing engine.
 * The values match the Prisma enums in apps/api/prisma/schema.prisma.
 */

export const ROLES = ["OWNER", "STAFF"] as const;
export type IRole = (typeof ROLES)[number];

export const PAYMENT_STATUSES = ["PAID", "PENDING"] as const;
export type IPaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const DELIVERY_STATUSES = ["PENDING", "DELIVERED", "RETURNED"] as const;
export type IDeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const PAYMENT_METHODS = [
  "BKASH",
  "NAGAD",
  "ROCKET",
  "CASH_ON_DELIVERY",
  "BANK",
  "OTHER",
] as const;
export type IPaymentMethod = (typeof PAYMENT_METHODS)[number];

export const SHIPMENT_METHODS = ["COURIER", "LUGGAGE", "CARGO", "POST"] as const;
export type IShipmentMethod = (typeof SHIPMENT_METHODS)[number];

export const SHIPMENT_STATUSES = ["PREPARING", "IN_TRANSIT", "ARRIVED"] as const;
export type IShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const EXPENSE_TYPES = ["FACEBOOK_ADS", "PACKAGING", "LOCAL_DELIVERY", "OTHER"] as const;
export type IExpenseType = (typeof EXPENSE_TYPES)[number];

export const CURRENCIES = ["EUR", "BDT"] as const;
export type ICurrency = (typeof CURRENCIES)[number];

/** Human labels for the UI and the Excel export. */
export const ROLE_LABELS: Record<IRole, string> = { OWNER: "Owner", STAFF: "Staff" };

export const PAYMENT_STATUS_LABELS: Record<IPaymentStatus, string> = {
  PAID: "Paid",
  PENDING: "Pending",
};

export const DELIVERY_STATUS_LABELS: Record<IDeliveryStatus, string> = {
  PENDING: "Pending",
  DELIVERED: "Delivered",
  RETURNED: "Returned",
};

export const PAYMENT_METHOD_LABELS: Record<IPaymentMethod, string> = {
  BKASH: "bKash",
  NAGAD: "Nagad",
  ROCKET: "Rocket",
  CASH_ON_DELIVERY: "COD",
  BANK: "Bank",
  OTHER: "Other",
};

export const SHIPMENT_METHOD_LABELS: Record<IShipmentMethod, string> = {
  COURIER: "Courier",
  LUGGAGE: "Luggage",
  CARGO: "Cargo",
  POST: "Post",
};

export const SHIPMENT_STATUS_LABELS: Record<IShipmentStatus, string> = {
  PREPARING: "Preparing",
  IN_TRANSIT: "In transit",
  ARRIVED: "Arrived",
};

export const EXPENSE_TYPE_LABELS: Record<IExpenseType, string> = {
  FACEBOOK_ADS: "Facebook ads",
  PACKAGING: "Packaging",
  LOCAL_DELIVERY: "Local delivery",
  OTHER: "Other",
};

/** The reason stored on adjustments created by "Count stock". */
export const STOCK_COUNT_REASON = "Stock count";
