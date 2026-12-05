"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { useMediaQuery } from "@/storefront/hooks/useMediaQuery";

type Variant = "default" | "link" | "view" | "none";

const INTERACTIVE = "a, button, [role='button'], summary, label, select, input[type='submit']";

/**
 * Gold dot + trailing ring. Only for a fine pointer with motion allowed.
 * Hover states: links/buttons grow the ring; `data-cursor="view"` (+ `data-cursor-label`) shows a labelled disc.
 */
export default function CustomCursor() {
  const enabled = useMediaQuery("(pointer: fine) and (prefers-reduced-motion: no-preference)");
  const [variant, setVariant] = useState<Variant>("default");
  const [label, setLabel] = useState("");
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);

  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const ringX = useSpring(x, { stiffness: 380, damping: 32, mass: 0.5 });
  const ringY = useSpring(y, { stiffness: 380, damping: 32, mass: 0.5 });

  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add("has-custom-cursor");

    const onMove = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
      setVisible(true);
      const target = e.target instanceof Element ? e.target : null;
      const custom = target?.closest<HTMLElement>("[data-cursor]");
      // Form fields and small controls (quantity steppers): native cursor, no ring on top of the text.
      if (target?.closest("input, textarea, select, [data-cursor='none']")) {
        setVariant("none");
        setLabel("");
      } else if (custom) {
        setVariant((custom.dataset.cursor as Variant) || "view");
        setLabel(custom.dataset.cursorLabel ?? "");
      } else {
        setVariant(target?.closest(INTERACTIVE) ? "link" : "default");
        setLabel("");
      }
    };
    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      root.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const size = variant === "view" ? 92 : variant === "link" ? 46 : 34;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[100]">
      <motion.div
        className="absolute top-0 left-0 flex items-center justify-center rounded-full border"
        style={{ x: ringX, y: ringY, translateX: "-50%", translateY: "-50%" }}
        animate={{
          width: size,
          height: size,
          opacity: visible && variant !== "none" ? 1 : 0,
          scale: pressed ? 0.85 : 1,
          backgroundColor:
            variant === "view"
              ? "rgba(16,13,10,0.92)"
              : variant === "link"
                ? "rgba(201,163,90,0.08)"
                : "rgba(201,163,90,0)",
          borderColor: variant === "view" ? "rgba(201,163,90,0.9)" : "rgba(201,163,90,0.75)",
        }}
        transition={{ type: "spring", stiffness: 300, damping: 26 }}
        initial={false}
      >
        <AnimatePresence>
          {variant === "view" && (
            <motion.span
              key="label"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              className="text-gold-soft text-[0.68rem] font-semibold tracking-[0.2em] uppercase"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
      <motion.div
        className="bg-gold absolute top-0 left-0 size-1.5 rounded-full"
        style={{ x, y, translateX: "-50%", translateY: "-50%" }}
        animate={{ opacity: visible && variant !== "view" && variant !== "none" ? 1 : 0 }}
        transition={{ duration: 0.15 }}
      />
    </div>
  );
}
