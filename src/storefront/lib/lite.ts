"use client";

import { useEffect, type RefObject } from "react";
import { scroll, useMotionValue, type MotionValue } from "motion/react";

/** Lite mode: see lite-script.ts (decided in <head> before the first paint). */

/** True in lite mode. Client only: call it in effects or event handlers, not during render. */
export function isLite(): boolean {
  return typeof document !== "undefined" && document.documentElement.classList.contains("lite");
}

type Offset = NonNullable<Parameters<typeof scroll>[1]>["offset"];

/**
 * Scroll progress (0..1) of `target` through the viewport, like motion's useScroll().scrollYProgress,
 * but nothing listens to scrolling in lite mode: the value stays 0 (no parallax, no per-frame work).
 */
export function useScrollProgress(target: RefObject<HTMLElement | null>, offset?: Offset): MotionValue<number> {
  const progress = useMotionValue(0);
  useEffect(() => {
    if (isLite()) return;
    // Two parameters on purpose: motion then listens to scroll/resize events (scrollInfo). With a
    // one-parameter callback and no target it runs a frame loop forever, even while nothing scrolls
    // (measured: half of every second of main-thread time on a throttled phone).
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    return scroll((p: number, _info: unknown) => progress.set(p), {
      ...(target.current ? { target: target.current } : {}),
      ...(offset ? { offset } : {}),
    });
    // offset is a constant literal at every call site
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, target]);
  return progress;
}
