"use client";

import { useRef } from "react";
import { motion, useTransform } from "motion/react";
import { useScrollProgress } from "@/storefront/lib/lite";
import { useSectionT } from "@/storefront/providers/SectionContent";
import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { Link } from "@/storefront/lib/router";
import { BrandMark } from "@/storefront/ui/Logo";
import Magnetic from "./experience/Magnetic";
import { Reveal } from "./experience/Reveal";

export default function FlashSale() {
  const t = useSectionT();
  const ref = useRef(null);
  // Background mark parallax (off in lite mode).
  const scrollYProgress = useScrollProgress(ref, ["start end", "end start"]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-25, 25]);
  const y = useTransform(scrollYProgress, [0, 1], ["20%", "-20%"]);

  return (
    <section ref={ref} className="container mx-auto px-6 py-16 lg:px-8">
      <div className="grain bg-ink text-ivory relative isolate overflow-hidden rounded-[2.5rem] px-8 py-16 sm:px-16 lg:py-24">
        <motion.div
          aria-hidden="true"
          style={{ rotate, y }}
          className="pointer-events-none absolute -end-10 top-1/2 -z-10 w-72 -translate-y-1/2 opacity-[0.12] sm:w-96"
        >
          <BrandMark />
        </motion.div>
        <div className="glow text-gold/20 absolute -start-32 -top-32 -z-10 size-96 rounded-full" />

        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <Reveal className="max-w-2xl">
            <span className="text-gold text-xs font-semibold tracking-[0.4em] uppercase">
              {t("home.flashSaleEyebrow")}
            </span>
            <h2 className="font-display mt-5 text-5xl leading-none font-medium sm:text-7xl">
              <span className="text-gold-gradient italic">{t("home.flashSale")}</span>
            </h2>
            <p className="text-ivory/65 mt-6 text-lg">{t("home.flashSaleText")}</p>
          </Reveal>
          <Reveal delay={0.2}>
            <Magnetic>
              <Link
                to="/products"
                className="group border-gold/50 text-ivory hover:bg-gold hover:text-ink inline-flex items-center gap-3 rounded-full border px-9 py-4 text-sm font-bold tracking-[0.2em] uppercase transition-colors duration-500"
              >
                {t("home.shopOffers")}
                <ArrowRightIcon className="size-4 transition-transform duration-500 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </Link>
            </Magnetic>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
