import { motion as Motion } from "motion/react";
import { useSectionT } from "@/storefront/providers/SectionContent";
import {
  TruckIcon,
  ShieldCheckIcon,
  LifebuoyIcon,
} from "@heroicons/react/24/outline";
import { EASE_LUXE, SectionHeading } from "./experience/Reveal";

const features = [
  { key: "shipping", icon: TruckIcon },
  { key: "payment", icon: ShieldCheckIcon },
  { key: "support", icon: LifebuoyIcon },
];

export default function Features() {
  const t = useSectionT();
  return (
    <section className="bg-background py-28">
      <div className="container mx-auto px-6 lg:px-8">
        <SectionHeading eyebrow={t("home.featuresLabel")} title={t("home.featuresTitle")} />

        <div className="border-line mt-20 grid grid-cols-1 border-t md:grid-cols-3">
          {features.map((f, i) => (
            <Motion.div
              key={f.key}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.9, delay: i * 0.15, ease: EASE_LUXE }}
              className="group border-line hover:bg-canvas relative flex flex-col gap-6 border-b px-2 py-12 transition-colors duration-700 md:border-e md:px-10 md:last:border-e-0"
            >
              <span className="bg-gold absolute inset-x-0 top-0 h-px origin-left scale-x-0 transition-transform duration-700 ease-luxe group-hover:scale-x-100 rtl:origin-right" />
              <div className="flex items-center justify-between">
                <span className="font-display text-gold text-5xl font-medium">0{i + 1}</span>
                <span className="border-line group-hover:border-gold group-hover:bg-ink flex size-14 items-center justify-center rounded-full border transition-all duration-700">
                  <f.icon className="text-primary group-hover:text-gold size-6 transition-colors duration-700" strokeWidth={1.4} />
                </span>
              </div>
              <h3 className="font-display text-foreground text-3xl font-medium">
                {t(`home.features.${f.key}.title`)}
              </h3>
              <p className="text-muted max-w-xs leading-relaxed">{t(`home.features.${f.key}.desc`)}</p>
            </Motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
