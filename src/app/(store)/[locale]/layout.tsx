import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Alexandria,
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Manrope,
} from "next/font/google";
import { INTRO_SCRIPT } from "@/storefront/components/experience/Intro";
import RouteProgress from "@/storefront/components/experience/RouteProgress";
import StoreProviders from "@/storefront/providers/StoreProviders";
import { isStoreLocale, STORE_LOCALES } from "@/storefront/lib/site";
import { metadataBase, ogLocale, seoText, SITE_NAME } from "@/storefront/lib/seo";

import "@/storefront/styles/store.css";

// Latin: Cormorant (display serif) + Manrope (UI). Arabic: Alexandria (display: modern, clear at large sizes),
// IBM Plex Sans Arabic (UI). The wordmark is Latin in both languages.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const alexandria = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-alexandria", display: "swap" });
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
});
const fontVars = [cormorant, manrope, alexandria, plexArabic].map((f) => f.variable).join(" ");

export function generateStaticParams() {
  return STORE_LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    metadataBase: metadataBase(),
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    description: seoText(locale, "siteDescription"),
    openGraph: { type: "website", siteName: SITE_NAME, locale: ogLocale(locale) },
  };
}

export default async function StoreRootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isStoreLocale(locale)) notFound();

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={fontVars}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        <RouteProgress />
        <StoreProviders locale={locale}>{children}</StoreProviders>
      </body>
    </html>
  );
}
