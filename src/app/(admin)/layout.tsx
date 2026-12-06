import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { locales, localeSettings } from "@/i18n";
import { Cormorant_Garamond, Readex_Pro } from "next/font/google";
import Providers from "@/components/providers";
import RouteProgress from "@/storefront/components/experience/RouteProgress";

import "./globals.css";

// Variable font: no weight list = one file per subset covering 160-700 (was 5 static weights).
const readexPro = Readex_Pro({
  subsets: ["arabic", "latin"],
  variable: "--font-readex",
  display: "swap",
});
// Brand fonts: serif titles in English, calligraphic Arabic wordmark.
// Arabic UI (body + titles + numbers) uses Readex Pro only, see globals.css.
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});
const fontVars = [readexPro, cormorant].map((f) => f.variable).join(" ");

export const metadata: Metadata = {
  title: {
    default: "B-Customer Admin",
    template: "%s · B-Customer Admin",
  },
  description: "B-Customer store administration",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // lang/dir on <html> (not only on the [locale] wrapper): dialogs, menus and
  // toasts are portalled to <body>, and number inputs format digits by `lang`.
  const locale = await getLocale().catch(() => "en");
  const settings = localeSettings[(locales as readonly string[]).includes(locale) ? (locale as (typeof locales)[number]) : "en"];
  return (
    <html
      lang={settings.language}
      dir={settings.direction}
      suppressHydrationWarning
      className={fontVars}
    >
      <body className="min-h-svh font-sans antialiased">
        <RouteProgress />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
