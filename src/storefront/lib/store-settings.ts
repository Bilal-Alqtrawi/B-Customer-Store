/**
 * Store settings edited in the dashboard (Store → Settings / SEO), table `site_settings`
 * (migration 010). Pure module: used by the store, the admin and the server loader.
 * Empty values fall back to the built-in defaults below / the store locale JSON.
 */

export type Localized = { en: string; ar: string };

export interface StorePricing {
  currency: string;
  /** 0.1 = 10 % */
  taxRate: number;
  shippingFee: number;
  /** null = never free */
  freeShippingThreshold: number | null;
}

export interface StoreContent {
  name: Localized;
  logoUrl: string;
  contact: { email: string; phone: string; whatsapp: string; address: Localized };
  socials: { instagram: string; facebook: string; x: string; tiktok: string };
  announcement: { enabled: boolean; text: Localized; link: string };
  seo: { title: Localized; description: Localized; ogImage: string };
  /** Payment methods the merchant offers (migration 013). Checked again by place_guest_order. */
  payments: { cod: boolean; transfer: boolean; transferDetails: Localized };
}

/** Active delivery zone (table delivery_zones). */
export interface DeliveryZone {
  id: string;
  name: Localized;
  fee: number;
}

export interface StoreSettings extends StoreContent {
  pricing: StorePricing;
}

const L = (en = "", ar = ""): Localized => ({ en, ar });

/** West Bank defaults (2026-12-05): shekels, tax included in prices, flat delivery fee. */
export const DEFAULT_PRICING: StorePricing = {
  currency: "ILS",
  taxRate: 0,
  shippingFee: 20,
  freeShippingThreshold: null,
};

export const DEFAULT_CONTENT: StoreContent = {
  name: L(),
  logoUrl: "",
  contact: { email: "", phone: "", whatsapp: "", address: L() },
  socials: { instagram: "", facebook: "", x: "", tiktok: "" },
  announcement: { enabled: false, text: L(), link: "" },
  seo: { title: L(), description: L(), ogImage: "" },
  payments: { cod: true, transfer: false, transferDetails: L() },
};

export const DEFAULT_SETTINGS: StoreSettings = { ...DEFAULT_CONTENT, pricing: DEFAULT_PRICING };

/** Brand name used when the dashboard leaves it empty. */
export const FALLBACK_STORE_NAME = "B-Customer";

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const loc = (v: unknown): Localized => {
  const o = obj(v);
  return { en: str(o.en), ar: str(o.ar) };
};
const num = (v: unknown, fallback: number) => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : fallback;
};

/** Accepts anything from the DB (partial/old jsonb) and returns a complete object. */
export function normalizeContent(raw: unknown): StoreContent {
  const c = obj(raw);
  const contact = obj(c.contact);
  const socials = obj(c.socials);
  const ann = obj(c.announcement);
  const seo = obj(c.seo);
  const pay = obj(c.payments);
  return {
    name: loc(c.name),
    logoUrl: str(c.logoUrl),
    contact: {
      email: str(contact.email),
      phone: str(contact.phone),
      whatsapp: str(contact.whatsapp),
      address: loc(contact.address),
    },
    socials: {
      instagram: str(socials.instagram),
      facebook: str(socials.facebook),
      x: str(socials.x),
      tiktok: str(socials.tiktok),
    },
    announcement: { enabled: ann.enabled === true, text: loc(ann.text), link: str(ann.link) },
    seo: { title: loc(seo.title), description: loc(seo.description), ogImage: str(seo.ogImage) },
    payments: {
      cod: pay.cod !== false,
      transfer: pay.transfer === true,
      transferDetails: loc(pay.transferDetails),
    },
  };
}

/** NULL = never free. Missing or invalid = the default (never "free from 0"). */
function freeFrom(v: SiteSettingsRow["free_shipping_threshold"]): number | null {
  if (v === null) return null;
  const n = num(v, NaN);
  return n >= 0 ? n : DEFAULT_PRICING.freeShippingThreshold;
}

export interface SiteSettingsRow {
  currency?: string | null;
  tax_rate?: number | string | null;
  shipping_fee?: number | string | null;
  free_shipping_threshold?: number | string | null;
  content?: unknown;
}

export function normalizeSettings(row: SiteSettingsRow | null | undefined): StoreSettings {
  if (!row) return DEFAULT_SETTINGS;
  const currency = str(row.currency).toUpperCase();
  return {
    ...normalizeContent(row.content),
    pricing: {
      currency: /^[A-Z]{3}$/.test(currency) ? currency : DEFAULT_PRICING.currency,
      taxRate: num(row.tax_rate, DEFAULT_PRICING.taxRate),
      shippingFee: num(row.shipping_fee, DEFAULT_PRICING.shippingFee),
      freeShippingThreshold: freeFrom(row.free_shipping_threshold),
    },
  };
}

/** Picks the locale's text, or `fallback` when the dashboard left it empty. */
export function pickText(value: Localized, locale: string, fallback = ""): string {
  const first = locale === "ar" ? value.ar : value.en;
  return first || fallback;
}

export function storeName(settings: StoreSettings, locale: string): string {
  return pickText(settings.name, locale, settings.name.en || FALLBACK_STORE_NAME);
}

export interface DeliveryZoneRow {
  id: string;
  name_en: string;
  name_ar: string;
  fee: number | string;
}

export function normalizeZones(rows: DeliveryZoneRow[] | null | undefined): DeliveryZone[] {
  return (rows ?? []).map((r) => ({
    id: r.id,
    name: { en: r.name_en, ar: r.name_ar || r.name_en },
    fee: num(r.fee, 0),
  }));
}
