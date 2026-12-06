"use client";

import { useRef } from "react";
import ProductImage from "@/storefront/ui/ProductImage";
import { motion as Motion, useTransform } from "motion/react";
import { useScrollProgress } from "@/storefront/lib/lite";
import { useSectionT } from "@/storefront/providers/SectionContent";
import { ABOUT_IMAGE } from "@/storefront/lib/landing";
import { features } from "../data/features";
import { EASE_LUXE, Reveal, SectionHeading } from "./experience/Reveal";

function AboutUs() {
  const t = useSectionT();
  const imageRef = useRef(null);
  // Image parallax (off in lite mode).
  const scrollYProgress = useScrollProgress(imageRef, ["start end", "end start"]);
  const imageY = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);

  return (
    <section className="bg-background py-28" id="aboutUs">
      <div className="container mx-auto px-6 lg:px-8">
        <SectionHeading eyebrow={t("home.aboutLabel")} title={t("home.aboutHeadline")} />

        <div className="mt-20 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          {/* Arch-framed image with scroll parallax (the arch echoes the drop logo). */}
          <Reveal className="lg:col-span-5">
            <div
              ref={imageRef}
              className="bg-surface relative aspect-[4/5] h-full min-h-96 overflow-hidden rounded-t-[50%_35%] rounded-b-[2rem]"
            >
              <Motion.div style={{ y: imageY }} className="absolute -inset-y-[14%] inset-x-0">
                <ProductImage
                  src={t("image.about", ABOUT_IMAGE)}
                  alt={t("home.aboutImageAlt")}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover sepia-[.25]"
                />
              </Motion.div>
              <div className="from-ink/60 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
              <span className="font-display text-ivory absolute start-8 bottom-8 text-2xl italic">
                {t("home.philosophy")}
              </span>
            </div>
          </Reveal>

          <div className="flex flex-col justify-between gap-12 lg:col-span-7 lg:ps-8">
            <Reveal delay={0.1}>
              <p className="font-display text-foreground text-3xl leading-snug md:text-4xl">
                {t("home.philosophyLead")}{" "}
                <span className="text-primary italic">{t("home.philosophyHighlight")}</span>
              </p>
              <p className="text-muted mt-6 max-w-xl text-lg leading-relaxed">
                {t("home.philosophyBody")}
              </p>
            </Reveal>

            <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {features.map((feature, i) => (
                <Motion.div
                  key={feature.key}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.8, delay: i * 0.1, ease: EASE_LUXE }}
                  className="group border-line flex gap-5 border-t pt-6"
                >
                  <feature.icon className="text-gold size-7 shrink-0 transition-transform duration-500 group-hover:-translate-y-1" strokeWidth={1.3} />
                  <div>
                    <h3 className="text-foreground font-semibold">
                      {t(`home.aboutFeatures.${feature.key}.name`)}
                    </h3>
                    <p className="text-muted mt-1.5 text-sm leading-relaxed">
                      {t(`home.aboutFeatures.${feature.key}.description`)}
                    </p>
                  </div>
                </Motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutUs;
