/** Business constants — single source for pricing calculations */

// Tax, shipping and currency moved to the dashboard (Store settings, `site_settings`).
// Read them with `getPricing()` from `./pricing`.

export const QUERY_STALE_TIME = 5 * 60 * 1000; // 5 minutes
export const QUERY_CACHE_TIME = 10 * 60 * 1000; // 10 minutes

export const PAYMENT_METHODS = [
  { id: "credit_card" as const, labelKey: "checkout.creditCard" },
  { id: "paypal" as const, labelKey: "checkout.payPal" },
  { id: "cash_on_delivery" as const, labelKey: "checkout.cashOnDelivery" },
  { id: "bank_transfer" as const, labelKey: "checkout.bankTransfer" },
];

export const ORDER_STATUS_STEPS = [
  "pending",
  "processing",
  "shipped",
  "delivered",
] as const;
