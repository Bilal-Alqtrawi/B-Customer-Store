import type { Metadata } from "next";
import Home from "@/storefront/pages/Home";
import Intro from "@/storefront/components/experience/Intro";
import { alternatesFor, seoText } from "@/storefront/lib/seo";
import { getLandingSections, getStoreSettings } from "@/server/store-content";
import { pickText, storeName } from "@/storefront/lib/store-settings";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const settings = await getStoreSettings();
  const { seo } = settings;
  // No SEO title in the dashboard: use the merchant's store name, else the built-in title.
  const hasOwnName = Boolean(settings.name.en || settings.name.ar);
  const fallbackTitle = hasOwnName ? storeName(settings, locale) : seoText(locale, "homeTitle");
  return {
    title: { absolute: pickText(seo.title, locale, fallbackTitle) },
    description: pickText(seo.description, locale, seoText(locale, "homeDescription")),
    alternates: alternatesFor(locale, "/"),
  };
}

export default async function Page() {
  const sections = await getLandingSections();
  return (
    <>
      <Intro />
      <Home sections={sections} />
    </>
  );
}
