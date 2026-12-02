import { createInstance, type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import en from "@/storefront/i18n/locales/en.json";
import ar from "@/storefront/i18n/locales/ar.json";

export function createStoreI18n(lng: string): i18n {
  const instance = createInstance();
  instance.use(initReactI18next).init({
    lng: lng === "ar" ? "ar" : "en",
    fallbackLng: "en",
    resources: { en: { translation: en }, ar: { translation: ar } },
    interpolation: { escapeValue: false },
    initAsync: false,
    react: { useSuspense: false },
  });
  return instance;
}
