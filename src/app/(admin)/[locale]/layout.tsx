import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { locales, localeSettings } from "@/i18n";
import { SessionWatcher } from "@/components/auth/SessionWatcher";
import { LocaleDocumentSync } from "@/components/layout/LocaleDocumentSync";

export const metadata: Metadata = {
  title: {
    // absolute: the root admin layout's template would otherwise wrap this again
    // ("B-Customer Admin · B-Customer Admin").
    absolute: "B-Customer Admin",
    template: "%s · B-Customer Admin",
  },
  description: "B-Customer store administration",
};

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  // Ensure that the incoming `locale` is valid
  if (!locales.includes(locale as (typeof locales)[number])) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages({ locale });

  const { direction, language } =
    localeSettings[locale as (typeof locales)[number]];

  return (
    <NextIntlClientProvider messages={messages} locale={locale}>
      <div dir={direction} lang={language}>
        {children}
      </div>
      <SessionWatcher />
      <LocaleDocumentSync lang={language} dir={direction} />
    </NextIntlClientProvider>
  );
}
