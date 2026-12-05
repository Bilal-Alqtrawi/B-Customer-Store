"use client";

import { useEffect } from "react";

const SELECTOR = ".text-gold-gradient";

/**
 * The gold shimmer animates background-position, which repaints the text every frame.
 * This pauses it (`.is-offscreen` in store.css) while the text is outside the viewport.
 * Text it never sees keeps shimmering, so the worst case is the old behaviour.
 */
export default function ShimmerPause() {
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.classList.toggle("is-offscreen", !e.isIntersecting);
    });
    // observe() twice on the same element is a no-op, so a full rescan is safe.
    const scan = () => document.querySelectorAll(SELECTOR).forEach((el) => io.observe(el));

    let frame = 0;
    const mo = new MutationObserver(() => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        scan();
      });
    });
    scan();
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
    };
  }, []);

  return null;
}
