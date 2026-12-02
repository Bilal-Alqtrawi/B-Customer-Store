// i18n configuration file
export const locales = ["en", "es", "fr", "de", "ar"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";

// Locale-specific settings
export const localeSettings: Record<
  Locale,
  { direction: "ltr" | "rtl"; language: string }
> = {
  en: { direction: "ltr", language: "en" },
  es: { direction: "ltr", language: "es" },
  fr: { direction: "ltr", language: "fr" },
  de: { direction: "ltr", language: "de" },
  ar: { direction: "rtl", language: "ar" },
};
