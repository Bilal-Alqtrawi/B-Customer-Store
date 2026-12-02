"use client";

import { motion, useScroll, useSpring } from "motion/react";

/** Thin gold reading-progress line at the very top of the page. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="from-primary via-accent to-gold fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r rtl:origin-right"
    />
  );
}
