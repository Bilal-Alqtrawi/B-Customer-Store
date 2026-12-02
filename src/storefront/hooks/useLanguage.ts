"use client";

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { usePathname, useRouter } from "next/navigation";
import { useLocale } from "@/storefront/lib/router";

/** Language = the URL locale segment. Switching language swaps that segment. */
export function useLanguage() {
  const { i18n } = useTranslation();
  const locale = useLocale();
  const pathname = usePathname() ?? `/${locale}`;
  const router = useRouter();

  const changeLanguage = useCallback(
    (lang: string) => {
      const rest = pathname.replace(new RegExp(`^/${locale}`), "") || "";
      const qs = typeof window !== "undefined" ? window.location.search : "";
      document.cookie = `NEXT_LOCALE=${lang}; path=/; max-age=31536000`;
      router.push(`/${lang}${rest}${qs}`);
    },
    [pathname, locale, router],
  );

  const isRTL = i18n.language === "ar";
  return {
    language: i18n.language,
    direction: isRTL ? "rtl" : "ltr",
    changeLanguage,
    isRTL,
    isLTR: !isRTL,
  };
}

export default useLanguage;
