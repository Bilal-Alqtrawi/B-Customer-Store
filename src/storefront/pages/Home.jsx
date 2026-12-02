"use client";

import { useTranslation } from "react-i18next";
import Hero from "@/storefront/components/Hero";
import Features from "@/storefront/components/Features";
import FeaturedProducts from "@/storefront/features/products/FeaturedProducts";
import FlashSale from "@/storefront/components/FlashSale";
import AboutUs from "@/storefront/components/AboutUs";
import Testimonials from "@/storefront/components/Testimonials";
import Newsletter from "@/storefront/components/Newsletter";
import Marquee from "@/storefront/components/experience/Marquee";

export default function Home() {
  const { t } = useTranslation();
  const ticker = t("home.marquee", { returnObjects: true });

  return (
    <div className="flex flex-col">
      <Hero />
      <Marquee
        items={Array.isArray(ticker) ? ticker : []}
        className="border-gold/20 bg-ink-soft text-gold-soft font-display border-y py-5 text-xl tracking-[0.15em] uppercase italic"
      />
      <Features />
      <FeaturedProducts />
      <FlashSale />
      <AboutUs />
      <Testimonials />
      <Newsletter />
    </div>
  );
}
