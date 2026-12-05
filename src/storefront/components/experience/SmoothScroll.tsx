"use client";

import { useEffect, useRef } from "react";
import Lenis from "lenis";
import { usePathname } from "next/navigation";

const SCROLL_EVENT = "bc:scroll-to";

/**
 * Scroll the store page (goes through Lenis when it runs). Use this instead of
 * window.scrollTo: Lenis keeps its own target and pulls a plain scrollTo back.
 */
export function scrollToTop(smooth = false) {
  window.dispatchEvent(new CustomEvent(SCROLL_EVENT, { detail: { top: 0, smooth } }));
}

const currentUrl = () => window.location.pathname + window.location.search;

/**
 * Inertia scrolling (Lenis) for the store, and the store's scroll position rules:
 * - a new page starts at the top;
 * - back/forward returns to where the user was on that page (e.g. a product list);
 * - #hash links are left to the anchor handling.
 * Lenis is off for touch devices and reduced motion. It pauses while a modal locks the body
 * (`modal-open` class or overflow hidden).
 */
export default function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const positions = useRef(new Map<string, number>());
  // Saved position of the page we are going back/forward to, read at popstate time
  // (later scroll events from the old page would overwrite it).
  const backTarget = useRef<number | null>(null);

  const scrollTo = (top: number, smooth = false) => {
    const lenis = lenisRef.current;
    if (lenis) lenis.scrollTo(top, { immediate: !smooth, force: true });
    if (!lenis || !smooth) window.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
  };

  useEffect(() => {
    // We restore positions ourselves (the browser would race the new page's render).
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    const remember = () => positions.current.set(currentUrl(), window.scrollY);
    const onPopState = () => {
      backTarget.current = positions.current.get(currentUrl()) ?? 0;
    };
    const onScrollTo = (e: Event) => {
      const { top, smooth } = (e as CustomEvent<{ top: number; smooth?: boolean }>).detail;
      scrollTo(top, smooth);
    };
    window.addEventListener("scroll", remember, { passive: true });
    window.addEventListener("popstate", onPopState);
    window.addEventListener(SCROLL_EVENT, onScrollTo);

    let lenis: Lenis | null = null;
    let observer: MutationObserver | null = null;
    // Mouse/trackpad only: touch devices already have native momentum scrolling, and Lenis
    // would only add a never-ending requestAnimationFrame loop on phones.
    if (window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
      lenis = new Lenis({ autoRaf: true, lerp: 0.1, anchors: true, allowNestedScroll: true });
      lenisRef.current = lenis;
      const sync = () => {
        const body = document.body;
        const locked = body.classList.contains("modal-open") || body.style.overflow === "hidden";
        if (locked) lenis?.stop();
        else lenis?.start();
      };
      observer = new MutationObserver(sync);
      observer.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
    }

    return () => {
      window.removeEventListener("scroll", remember);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener(SCROLL_EVENT, onScrollTo);
      observer?.disconnect();
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (window.location.hash) return;

    const target = backTarget.current ?? 0;
    backTarget.current = null;

    // The new page may still be rendering (streamed content, cached queries):
    // retry for ~1 s until it is tall enough to reach the target.
    let frame = 0;
    let raf = 0;
    const apply = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollTo(Math.min(target, Math.max(max, 0)));
      if (target > max && frame++ < 60) raf = requestAnimationFrame(apply);
    };
    apply();
    // Once more after paint, so nothing from the old page pulls it back.
    const settle = requestAnimationFrame(() => requestAnimationFrame(apply));
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(settle);
    };
  }, [pathname]);

  return null;
}
