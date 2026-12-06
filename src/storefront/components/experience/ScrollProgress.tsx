"use client";

import { useRef } from "react";
import { motion, useSpring } from "motion/react";
import { useScrollProgress } from "@/storefront/lib/lite";

/** Thin gold reading-progress line at the very top of the page (hidden in lite mode). */
export default function ScrollProgress() {
  const page = useRef<HTMLElement | null>(null); // no target = the whole page
  const scaleX = useSpring(useScrollProgress(page), { stiffness: 140, damping: 30, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="scroll-progress from-primary via-accent to-gold fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r rtl:origin-right"
    />
  );
}
