"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_SETTINGS, type DeliveryZone, type StoreSettings } from "@/storefront/lib/store-settings";
import { setPricing } from "@/storefront/lib/pricing";

const Ctx = createContext<StoreSettings>(DEFAULT_SETTINGS);
const ZonesCtx = createContext<DeliveryZone[]>([]);

/** Store settings from the dashboard, loaded once on the server by the store root layout. */
export function StoreSettingsProvider({
  settings,
  zones = [],
  children,
}: {
  settings: StoreSettings;
  zones?: DeliveryZone[];
  children: ReactNode;
}) {
  // Fill any group a stale cache entry may lack (e.g. `payments`, added in migration 013).
  const value = { ...DEFAULT_SETTINGS, ...settings };
  // Before children render, so every formatPrice()/calculateShipping() below sees it.
  setPricing(value.pricing);
  return (
    <Ctx.Provider value={value}>
      <ZonesCtx.Provider value={zones}>{children}</ZonesCtx.Provider>
    </Ctx.Provider>
  );
}

export function useStoreSettings(): StoreSettings {
  return useContext(Ctx);
}

/** Active delivery zones (Store → Delivery). Empty = one flat fee. */
export function useDeliveryZones(): DeliveryZone[] {
  return useContext(ZonesCtx);
}
