import { supabase } from "@/lib/supabase";
import { handleSupabaseError } from "@/lib/api";
import { revalidateStoreContent } from "@/server/actions/store-content";
import type { StoreTag } from "@/server/store-content";
import {
  normalizeSettings,
  type StoreContent,
  type StorePricing,
  type StoreSettings,
} from "@/storefront/lib/store-settings";
import { normalizeSections, type LandingSection } from "@/storefront/lib/landing";
import type { InfoSlug } from "@/storefront/lib/site";

/**
 * Store → Landing / Pages / Settings / SEO (migration 010). Writes go through Supabase with
 * the admin session (RLS `is_admin()`), then the store cache is expired server-side.
 */

async function refreshStore(tag: StoreTag) {
  try {
    await revalidateStoreContent([tag]);
  } catch (e) {
    // The save worked; the store just shows the change after its cache expires (max 1 h).
    console.warn("[store] could not refresh the store cache", e);
  }
}

// -- settings ------------------------------------------------------------------
const SETTINGS_COLUMNS = "currency, tax_rate, shipping_fee, free_shipping_threshold, content";

export async function getSiteSettings(): Promise<StoreSettings> {
  const { data, error } = await supabase.from("site_settings").select(SETTINGS_COLUMNS).maybeSingle();
  if (error) handleSupabaseError(error, "Failed to load store settings");
  return normalizeSettings(data);
}

export async function saveSiteSettings(pricing: StorePricing, content: StoreContent): Promise<StoreSettings> {
  const { data, error } = await supabase
    .from("site_settings")
    .update({
      currency: pricing.currency,
      tax_rate: pricing.taxRate,
      shipping_fee: pricing.shippingFee,
      free_shipping_threshold: pricing.freeShippingThreshold,
      content,
    })
    .eq("id", true)
    .select(SETTINGS_COLUMNS)
    .single();
  if (error) handleSupabaseError(error, "Failed to save store settings");
  await refreshStore("store-settings");
  return normalizeSettings(data);
}

// -- landing -------------------------------------------------------------------
export async function getLandingSectionsAdmin(): Promise<LandingSection[]> {
  const { data, error } = await supabase.from("landing_sections").select("key, enabled, sort_order, content");
  if (error) handleSupabaseError(error, "Failed to load landing sections");
  return normalizeSections(data);
}

/** Saves every section (order = array order). Rows exist from the migration seed. */
export async function saveLandingSections(sections: LandingSection[]): Promise<LandingSection[]> {
  const results = await Promise.all(
    sections.map((s, i) =>
      supabase
        .from("landing_sections")
        .update({ enabled: s.enabled, sort_order: (i + 1) * 10, content: s.content })
        .eq("key", s.key),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) handleSupabaseError(failed.error, "Failed to save landing sections");
  await refreshStore("store-landing");
  return getLandingSectionsAdmin();
}

// -- pages ---------------------------------------------------------------------
export interface StorePageRow {
  slug: InfoSlug;
  title_en: string;
  title_ar: string;
  body_en: string;
  body_ar: string;
  published: boolean;
  updated_at?: string;
}

export async function getStorePagesAdmin(): Promise<Partial<Record<InfoSlug, StorePageRow>>> {
  const { data, error } = await supabase
    .from("store_pages")
    .select("slug, title_en, title_ar, body_en, body_ar, published, updated_at");
  if (error) handleSupabaseError(error, "Failed to load pages");
  return Object.fromEntries((data ?? []).map((p) => [p.slug, p as StorePageRow]));
}

export async function saveStorePage(page: StorePageRow): Promise<StorePageRow> {
  const { slug, title_en, title_ar, body_en, body_ar, published } = page;
  const { data, error } = await supabase
    .from("store_pages")
    .upsert({ slug, title_en, title_ar, body_en, body_ar, published }, { onConflict: "slug" })
    .select("slug, title_en, title_ar, body_en, body_ar, published, updated_at")
    .single();
  if (error) handleSupabaseError(error, "Failed to save page");
  await refreshStore("store-pages");
  return data as StorePageRow;
}

/** Back to the built-in text: delete the row. */
export async function resetStorePage(slug: InfoSlug): Promise<void> {
  const { error } = await supabase.from("store_pages").delete().eq("slug", slug);
  if (error) handleSupabaseError(error, "Failed to reset page");
  await refreshStore("store-pages");
}

// -- delivery zones (migration 013) ---------------------------------------------
export interface DeliveryZoneRow {
  id?: string;
  name_en: string;
  name_ar: string;
  fee: number;
  is_active: boolean;
  sort_order?: number;
}

export async function getDeliveryZonesAdmin(): Promise<DeliveryZoneRow[]> {
  const { data, error } = await supabase
    .from("delivery_zones")
    .select("id, name_en, name_ar, fee, is_active, sort_order")
    .order("sort_order")
    .order("name_en");
  if (error) handleSupabaseError(error, "Failed to load delivery zones");
  return ((data ?? []) as DeliveryZoneRow[]).map((z) => ({ ...z, fee: Number(z.fee) }));
}

/** Saves the whole list (order = array order); zones missing from it are deleted. */
export async function saveDeliveryZones(zones: DeliveryZoneRow[], removedIds: string[]): Promise<DeliveryZoneRow[]> {
  if (removedIds.length) {
    const { error } = await supabase.from("delivery_zones").delete().in("id", removedIds);
    if (error) handleSupabaseError(error, "Failed to delete delivery zones");
  }
  const rows = zones.map((z, i) => ({
    ...(z.id ? { id: z.id } : {}),
    name_en: z.name_en.trim(),
    name_ar: z.name_ar.trim() || z.name_en.trim(),
    fee: z.fee,
    is_active: z.is_active,
    sort_order: (i + 1) * 10,
  }));
  const existing = rows.filter((r) => "id" in r);
  const fresh = rows.filter((r) => !("id" in r));
  if (existing.length) {
    const { error } = await supabase.from("delivery_zones").upsert(existing, { onConflict: "id" });
    if (error) handleSupabaseError(error, "Failed to save delivery zones");
  }
  if (fresh.length) {
    const { error } = await supabase.from("delivery_zones").insert(fresh);
    if (error) handleSupabaseError(error, "Failed to add delivery zones");
  }
  await refreshStore("store-zones");
  return getDeliveryZonesAdmin();
}
