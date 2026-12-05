import "server-only";
import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/server/supabase-server";
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  normalizeZones,
  type DeliveryZone,
  type StoreSettings,
} from "@/storefront/lib/store-settings";
import { DEFAULT_SECTIONS, normalizeSections, type LandingSection } from "@/storefront/lib/landing";
import type { InfoSlug } from "@/storefront/lib/site";

/** Cache tags. Admin saves call `revalidateStoreContent()` (server/actions/store-content.ts). */
export const STORE_TAGS = {
  settings: "store-settings",
  pages: "store-pages",
  landing: "store-landing",
  zones: "store-zones",
} as const;
export type StoreTag = (typeof STORE_TAGS)[keyof typeof STORE_TAGS];

/** Bump when a cached shape changes, so old cache entries are never served. */
const CACHE_VERSION = "v3";

/**
 * Cached loader that falls back to built-in defaults when Supabase is unreachable or a
 * migration is missing, so the store (and `next build`) never breaks. The fallback is
 * returned OUTSIDE the cache: a failure is never cached, the next request tries again.
 * (Before this, defaults cached while the tables were missing stayed for an hour.)
 */
function cachedLoader<T>(name: string, tag: StoreTag, load: () => Promise<T>, fallback: T) {
  const cached = unstable_cache(load, [name, CACHE_VERSION], { tags: [tag], revalidate: 3600 });
  return async (): Promise<T> => {
    try {
      return await cached();
    } catch (e) {
      console.warn(`[store] ${name} unavailable, using defaults:`, (e as Error).message);
      return fallback;
    }
  };
}

export const getStoreSettings = cachedLoader<StoreSettings>(
  "store-settings",
  STORE_TAGS.settings,
  async () => {
    const { data, error } = await supabasePublic()
      .from("site_settings")
      .select("currency, tax_rate, shipping_fee, free_shipping_threshold, content")
      .maybeSingle();
    if (error) throw error;
    return normalizeSettings(data);
  },
  DEFAULT_SETTINGS,
);

export const getLandingSections = cachedLoader<LandingSection[]>(
  "store-landing",
  STORE_TAGS.landing,
  async () => {
    const { data, error } = await supabasePublic()
      .from("landing_sections")
      .select("key, enabled, sort_order, content");
    if (error) throw error;
    return normalizeSections(data);
  },
  DEFAULT_SECTIONS,
);

export interface StorePage {
  slug: InfoSlug;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  updated_at: string;
}

/** Published pages only (RLS hides drafts from the anon client). */
export const getStorePages = cachedLoader<Partial<Record<InfoSlug, StorePage>>>(
  "store-pages",
  STORE_TAGS.pages,
  async () => {
    const { data, error } = await supabasePublic()
      .from("store_pages")
      .select("slug, title_en, title_ar, body_en, body_ar, updated_at")
      .eq("published", true);
    if (error) throw error;
    return Object.fromEntries((data ?? []).map((p) => [p.slug, p as StorePage]));
  },
  {},
);

/** Active delivery zones in display order. Empty = flat fee from Store settings. */
export const getDeliveryZones = cachedLoader<DeliveryZone[]>(
  "store-zones",
  STORE_TAGS.zones,
  async () => {
    const { data, error } = await supabasePublic()
      .from("delivery_zones")
      .select("id, name_en, name_ar, fee")
      .eq("is_active", true)
      .order("sort_order")
      .order("name_en");
    if (error) throw error;
    return normalizeZones(data);
  },
  [],
);
