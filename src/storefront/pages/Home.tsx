"use client";

import type { ComponentType } from "react";
import { useTranslation } from "react-i18next";
import Hero from "@/storefront/components/Hero";
import Features from "@/storefront/components/Features";
import FeaturedProducts from "@/storefront/features/products/FeaturedProducts";
import FlashSale from "@/storefront/components/FlashSale";
import AboutUs from "@/storefront/components/AboutUs";
import Testimonials from "@/storefront/components/Testimonials";
import Newsletter from "@/storefront/components/Newsletter";
import Marquee from "@/storefront/components/experience/Marquee";
import { SectionContent, useSectionT } from "@/storefront/providers/SectionContent";
import { DEFAULT_SECTIONS, type LandingKey, type LandingSection } from "@/storefront/lib/landing";

function Ticker() {
  const { t } = useTranslation();
  const st = useSectionT();
  // Dashboard value = one item per line; default = the array in the locale JSON.
  const custom = st("home.marquee", "");
  const fromJson = t("home.marquee", { returnObjects: true }) as unknown;
  const items = custom
    ? custom.split("\n").map((s) => s.trim()).filter(Boolean)
    : Array.isArray(fromJson)
      ? (fromJson as string[])
      : [];
  return (
    <Marquee
      items={items}
      className="border-gold/20 bg-ink-soft text-gold-soft font-display border-y py-5 text-xl tracking-[0.15em] uppercase italic"
    />
  );
}

const SECTIONS: Record<LandingKey, ComponentType> = {
  hero: Hero,
  marquee: Ticker,
  features: Features,
  featured: FeaturedProducts,
  flash_sale: FlashSale,
  about: AboutUs,
  testimonials: Testimonials,
  newsletter: Newsletter,
};

/** Home page: sections, order and text come from Store → Landing in the dashboard. */
export default function Home({ sections = DEFAULT_SECTIONS }: { sections?: LandingSection[] }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === "ar" ? "ar" : "en";

  return (
    <div className="flex flex-col">
      {sections
        .filter((s) => s.enabled)
        .map((s) => {
          const Section = SECTIONS[s.key];
          return (
            <SectionContent key={s.key} overrides={s.content[lang]}>
              <Section />
            </SectionContent>
          );
        })}
    </div>
  );
}
