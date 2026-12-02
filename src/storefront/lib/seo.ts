import type { Metadata } from "next";
import { getSiteUrl, STORE_LOCALES } from "./site";
import en from "@/storefront/i18n/locales/en.json";
import ar from "@/storefront/i18n/locales/ar.json";

export const SITE_NAME = "B-Customer";

/** canonical + hreflang alternates for a locale-less path like "/products" */
export function alternatesFor(locale: string, path: string): Metadata["alternates"] {
  const p = path === "/" ? "" : path;
  return {
    canonical: `/${locale}${p}`,
    languages: Object.fromEntries(STORE_LOCALES.map((l) => [l, `/${l}${p}`])),
  };
}

export function metadataBase(): URL {
  return new URL(getSiteUrl());
}


type SeoKey = keyof typeof en.seo;

/** Server-side translation of the `seo.*` strings (no i18next instance needed). */
export function seoText(
  locale: string,
  key: SeoKey,
  vars: Record<string, string | number> = {},
): string {
  const dict = (locale === "ar" ? ar : en).seo as Record<SeoKey, string>;
  return (dict[key] ?? en.seo[key]).replace(/\{\{(\w+)\}\}/g, (_, v) =>
    String(vars[v] ?? ""),
  );
}

export function ogLocale(locale: string): string {
  return locale === "ar" ? "ar_AR" : "en_US";
}
