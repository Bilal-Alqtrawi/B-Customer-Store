/** Absolute site origin (no trailing slash). Set NEXT_PUBLIC_SITE_URL in production. */
export function getSiteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (typeof window !== "undefined") return window.location.origin;
  return "http://localhost:3000";
}

export const STORE_LOCALES = ["en", "ar"] as const;
export type StoreLocale = (typeof STORE_LOCALES)[number];

export function isStoreLocale(v: string): v is StoreLocale {
  return (STORE_LOCALES as readonly string[]).includes(v);
}

/**
 * Fallback for the contact page when Store settings has no email. Empty = the email
 * button is hidden (never show a placeholder address to real customers).
 */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "";

/** Footer content pages (contact, FAQ, policies). */
export const INFO_PAGES = ["contact", "faq", "shipping", "privacy", "terms", "refunds"] as const;
export type InfoSlug = (typeof INFO_PAGES)[number];
