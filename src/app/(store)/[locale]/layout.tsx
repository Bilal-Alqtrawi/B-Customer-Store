import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Alexandria,
  Cormorant_Garamond,
  IBM_Plex_Sans_Arabic,
  Manrope,
} from "next/font/google";
import { INTRO_SCRIPT } from "@/storefront/components/experience/Intro";
import { LITE_SCRIPT } from "@/storefront/lib/lite-script";
import RouteProgress from "@/storefront/components/experience/RouteProgress";
import StoreProviders from "@/storefront/providers/StoreProviders";
import { isStoreLocale, STORE_LOCALES } from "@/storefront/lib/site";
import { metadataBase, ogLocale, seoText } from "@/storefront/lib/seo";
import { getDeliveryZones, getStoreSettings } from "@/server/store-content";
import { pickText, storeName } from "@/storefront/lib/store-settings";
import { setPricing } from "@/storefront/lib/pricing";

import "@/storefront/styles/store.css";

// Latin: Cormorant (display serif) + Manrope (UI). Arabic: Alexandria (display: modern, clear at large sizes),
// IBM Plex Sans Arabic (UI). The wordmark is Latin in both languages.
// Performance: only weights the store uses (Cormorant: 400/500/600 incl. italic; no 700), and the
// Arabic body font is not preloaded (each preload is downloaded on BOTH locales; on /ar the
// browser still fetches it as soon as the CSS applies, display: swap avoids blank text).
// Variable Cormorant: one file per style (normal + italic) instead of six static weight files.
// Alexandria stays preloaded: it sets the Arabic hero title (the LCP on /ar, the main market);
// without the preload the title waited for the CSS before its font started downloading.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: "variable",
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });
const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  variable: "--font-alexandria",
  display: "swap",
});
const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-arabic",
  display: "swap",
  preload: false,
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
  // Name, default title/description and OG image come from Store → SEO in the dashboard.
  const settings = await getStoreSettings();
  const name = storeName(settings, locale);
  const { seo } = settings;
  return {
    metadataBase: metadataBase(),
    title: { default: pickText(seo.title, locale, name), template: `%s | ${name}` },
    description: pickText(seo.description, locale, seoText(locale, "siteDescription")),
    openGraph: {
      type: "website",
      siteName: name,
      locale: ogLocale(locale),
      ...(seo.ogImage ? { images: [{ url: seo.ogImage }] } : {}),
    },
    ...(settings.logoUrl ? { icons: { icon: settings.logoUrl } } : {}),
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
  const [settings, zones] = await Promise.all([getStoreSettings(), getDeliveryZones()]);
  setPricing(settings.pricing); // server components that format prices

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={fontVars}
      suppressHydrationWarning
    >
      <head>
        {/* Lite mode first: the intro script reads html.lite. */}
        <script dangerouslySetInnerHTML={{ __html: LITE_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      </head>
      <body>
        <RouteProgress />
        <StoreProviders locale={locale} settings={settings} zones={zones}>{children}</StoreProviders>
      </body>
    </html>
  );
}
