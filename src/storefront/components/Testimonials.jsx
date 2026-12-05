import Image from "next/image";
import { motion } from "motion/react";
import { useSectionT } from "@/storefront/providers/SectionContent";
import { TESTIMONIAL_PEOPLE as testimonials } from "@/storefront/lib/landing";
import { EASE_LUXE, SectionHeading } from "./experience/Reveal";

function TestimonialCard({ testimonial, index }) {
  const t = useSectionT();
  return (
    <motion.figure
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.9, delay: index * 0.15, ease: EASE_LUXE }}
      className={`group border-ivory/10 bg-ivory/[0.03] hover:border-gold/40 relative flex flex-col justify-between gap-10 rounded-[2rem] border p-9 backdrop-blur transition-colors duration-700 ${
        index === 1 ? "lg:translate-y-12" : ""
      }`}
    >
      <span className="font-display text-gold/30 group-hover:text-gold/60 absolute end-8 top-4 text-8xl leading-none transition-colors duration-700">
        &rdquo;
      </span>
      <blockquote className="font-display text-ivory/90 relative text-2xl leading-snug italic">
        {t(`home.testimonials.${testimonial.key}.quote`)}
      </blockquote>
      <figcaption className="flex items-center gap-4">
        <Image
          src={t(`home.testimonials.${testimonial.key}.image`, testimonial.image)}
          alt={t(`home.testimonials.${testimonial.key}.name`, testimonial.name)}
          width={52}
          height={52}
          unoptimized
          className="ring-gold/40 size-13 rounded-full object-cover grayscale ring-1 transition duration-700 group-hover:grayscale-0"
        />
        <div>
          <div className="text-ivory font-semibold">{t(`home.testimonials.${testimonial.key}.name`, testimonial.name)}</div>
          <div className="text-gold text-xs tracking-[0.2em] uppercase">
            {t(`home.testimonials.${testimonial.key}.title`)}
          </div>
        </div>
      </figcaption>
    </motion.figure>
  );
}

function Testimonials() {
  const t = useSectionT();
  return (
    <section className="grain bg-ink relative overflow-hidden py-28 sm:py-36">
      <div className="bg-gold/10 absolute -top-40 left-1/2 size-[40rem] -translate-x-1/2 rounded-full blur-[160px]" />
      <div className="relative container mx-auto px-6 lg:px-8">
        <SectionHeading
          onDark
          eyebrow={t("home.testimonialsLabel")}
          title={t("home.testimonialsTitle")}
          lead={t("home.testimonialsText")}
        />
        <div className="mt-20 grid grid-cols-1 gap-8 lg:grid-cols-3 lg:pb-12">
          {testimonials.map((testimonial, i) => (
            <TestimonialCard key={testimonial.key} testimonial={testimonial} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
