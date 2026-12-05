import { DEFAULT_PRICING, type StorePricing } from "./store-settings";

/**
 * Current pricing rules (currency, tax, shipping) from Store settings.
 * Set once per render by `StoreSettingsProvider` (client) and by the store root layout
 * (server). Module-level on purpose: one store per deployment, the same values for every
 * request, and it lets `formatPrice()` keep its old call signature everywhere.
 * Display only: the server (`place_guest_order`) always recomputes the real totals.
 */
let current: StorePricing = DEFAULT_PRICING;

export function setPricing(next: StorePricing): void {
  current = next;
}

export function getPricing(): StorePricing {
  return current;
}
