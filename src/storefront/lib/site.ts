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

/** Shown on the contact page. Set NEXT_PUBLIC_SUPPORT_EMAIL to your real inbox. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@example.com";

/** Footer content pages (contact, FAQ, policies). */
export const INFO_PAGES = ["contact", "faq", "shipping", "privacy", "terms", "refunds"] as const;
export type InfoSlug = (typeof INFO_PAGES)[number];
