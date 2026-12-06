"use client";

import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useScrollProgress } from "@/storefront/lib/lite";
import { ArrowDownIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import { useSectionT } from "@/storefront/providers/SectionContent";
import { Link } from "@/storefront/lib/router";
import { BrandMark } from "@/storefront/ui/Logo";
import ProductImage from "@/storefront/ui/ProductImage";
import Magnetic from "./experience/Magnetic";

/**
 * One title line revealed from behind a mask. Plain CSS (`.hero-mask` in store.css): the hero is
 * above the fold, so its text must be visible before React hydrates (motion's `initial` kept it
 * hidden until the JS bundle loaded, which delayed the first paint on slow phones).
 */
function MaskLine({ text, delay, className = "" }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      {/* The line style (e.g. the gold shimmer) sits on an inner span: one element can't run
          two CSS animations from two classes, the later `animation` would cancel the other. */}
      <span className="hero-mask block" style={{ "--d": delay }}>
        {className ? <span className={`block ${className}`}>{text}</span> : text}
      </span>
    </span>
  );
}

/** Circular text around the hero mark. */
function RingText({ text }) {
  return (
    <svg viewBox="0 0 300 300" className="animate-spin-slow absolute inset-0 size-full" aria-hidden="true">
      <defs>
        <path id="hero-ring" d="M150 150 m-128 0 a128 128 0 1 1 256 0 a128 128 0 1 1 -256 0" />
      </defs>
      <text className="fill-gold/70 text-[13px] tracking-[0.42em] uppercase" style={{ fontFamily: "var(--font-display)" }}>
        <textPath href="#hero-ring">{text}</textPath>
      </text>
    </svg>
  );
}

function Hero() {
  const t = useSectionT();
  const heroImage = t("image.hero", "");
  const ref = useRef(null);

  // Scroll parallax: content drifts up and fades as the hero leaves (off in lite mode).
  const scrollYProgress = useScrollProgress(ref, ["start start", "end start"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const markY = useTransform(scrollYProgress, [0, 1], ["0%", "-20%"]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  // Pointer parallax on the mark.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [10, -10]), { stiffness: 120, damping: 20 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 20 });

  // Mouse only: on touch screens a finger drag would run the springs while the page scrolls.
  const onMove = (e) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };

  return (
    <section
      ref={ref}
      onPointerMove={onMove}
      className="grain bg-ink text-ivory relative isolate -mt-20 flex min-h-[100svh] items-center overflow-hidden pt-28 pb-20"
    >
      {/* Glows + hairline grid */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="glow text-gold/15 absolute -top-40 -start-40 size-[38rem] rounded-full" />
        <div className="glow text-primary/20 absolute -end-40 bottom-0 size-[32rem] rounded-full" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(201,163,90,0.06)_1px,transparent_1px)] bg-[size:12.5%_100%]" />
      </div>

      <div className="container mx-auto grid items-center gap-16 px-6 lg:grid-cols-12 lg:px-8">
        <motion.div style={{ y: contentY, opacity: fade }} className="lg:col-span-7">
          <div className="hero-in mb-8 flex items-center gap-4" style={{ "--d": "0.2s" }}>
            <span className="bg-gold h-px w-12" />
            <span className="text-gold-soft text-xs font-semibold tracking-[0.4em] uppercase">
              {t("hero.eyebrow")}
            </span>
          </div>

          <h1 className="font-display text-[clamp(3rem,8vw,7rem)] leading-[0.95] font-medium">
            <MaskLine text={t("hero.titleLine1")} delay="0.25s" />
            <MaskLine text={t("hero.titleLine2")} delay="0.37s" />
          </h1>
          <p className="font-display text-[clamp(3rem,8vw,7rem)] leading-[1.05] font-medium">
            <MaskLine text={t("hero.titleAccent")} delay="0.5s" className="text-gold-gradient italic" />
          </p>

          <p
            className="hero-in text-ivory/65 mt-8 max-w-xl text-lg leading-relaxed"
            style={{ "--d": "0.8s" }}
          >
            {t("hero.description")}
          </p>

          <div className="hero-in mt-12 flex flex-wrap items-center gap-6" style={{ "--d": "1s" }}>
            <Magnetic>
              <Link
                to="/products"
                className="group bg-gold text-ink hover:bg-gold-soft relative inline-flex items-center gap-3 overflow-hidden rounded-full px-9 py-4 text-sm font-bold tracking-[0.2em] uppercase transition-colors duration-500"
              >
                {t("hero.shopNow")}
                <ArrowRightIcon className="size-4 transition-transform duration-500 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
              </Link>
            </Magnetic>
            <Link
              to="/#aboutUs"
              className="text-ivory/80 hover:text-gold relative text-sm font-semibold tracking-[0.2em] uppercase transition-colors after:absolute after:-bottom-1.5 after:start-0 after:h-px after:w-full after:origin-left after:scale-x-50 after:bg-current after:transition-transform after:duration-500 hover:after:scale-x-100 rtl:after:origin-right"
            >
              {t("hero.explore")}
            </Link>
          </div>
        </motion.div>

        <motion.div
          style={{ y: markY }}
          className="relative mx-auto aspect-square w-full max-w-[26rem] lg:col-span-5"
        >
          <div className="hero-pop size-full" style={{ "--d": "0.3s" }}>
          <motion.div
            style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
            className="relative size-full"
          >
            <RingText text={t("hero.ring")} />
            <div className="border-gold/20 absolute inset-[14%] rounded-full border" />
            <div className="from-gold/10 absolute inset-[18%] rounded-full bg-radial to-transparent to-70%" />
            {heroImage ? (
              // Image chosen in Store → Landing replaces the brand mark inside the ring.
              <div className="absolute inset-[18%] overflow-hidden rounded-full">
                <ProductImage src={heroImage} alt="" fill priority sizes="(max-width: 1024px) 70vw, 26rem" className="object-cover" />
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <BrandMark animated delay={0.6} className="w-[38%] drop-shadow-[0_20px_60px_rgba(201,163,90,0.35)]" />
              </div>
            )}
          </motion.div>
          </div>
        </motion.div>
      </div>

      <motion.div
        style={{ opacity: fade }}
        className="text-ivory/50 absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 text-[0.65rem] tracking-[0.4em] uppercase"
      >
        {t("hero.scroll")}
        <span className="hero-bob">
          <ArrowDownIcon className="text-gold size-4" />
        </span>
      </motion.div>
    </section>
  );
}

export default Hero;
