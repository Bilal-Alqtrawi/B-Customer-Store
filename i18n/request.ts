import { notFound } from "next/navigation";
import { getRequestConfig, RequestConfig } from "next-intl/server";
import { locales, type Locale, defaultLocale } from "@/i18n";

export default getRequestConfig(
  async ({ requestLocale }): Promise<RequestConfig> => {
    const localeParam = await requestLocale;

    if (localeParam && !locales.includes(localeParam as Locale)) {
      notFound();
    }

    const finalLocale = localeParam || defaultLocale;

    let messages = {};
    try {
      messages = (await import(`../messages/${finalLocale}.json`)).default;
    } catch {
      messages = (await import(`../messages/${defaultLocale}.json`)).default;
    }

    return {
      locale: finalLocale as Locale,
      messages,
    };
  },
);
