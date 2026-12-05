"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Time each product stays on stage while the slideshow plays. */
export const SHOWCASE_INTERVAL_MS = 6500;

export type ShowcaseDir = "forward" | "back";

/**
 * State for the featured showcase: which product is on stage, the one it replaced
 * (kept visible under the wipe), and whether the slideshow is running.
 * The timer itself is the CSS progress bar (`onAnimationEnd` → next), so pausing
 * just freezes the bar where it is.
 */
export function useShowcase(count: number) {
  const [rawActive, setActive] = useState(0);
  // The list can shrink after a refetch: never point past its end.
  const active = count ? Math.min(rawActive, count - 1) : 0;
  const [previous, setPrevious] = useState<number | null>(null);
  const [dir, setDir] = useState<ShowcaseDir>("forward");
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (index: number, direction?: ShowcaseDir) => {
      if (!count) return;
      const target = ((index % count) + count) % count;
      if (target === active) return;
      setPrevious(active);
      setDir(direction ?? (target > active ? "forward" : "back"));
      setActive(target);
    },
    [count, active],
  );

  const next = useCallback(() => go(active + 1, "forward"), [go, active]);
  const prev = useCallback(() => go(active - 1, "back"), [go, active]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    const onVisibility = () => setPageHidden(document.hidden);
    sync();
    mq.addEventListener("change", sync);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      mq.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  /** Autoplay exists at all (off for reduced motion or a single product). */
  const autoplay = !reducedMotion && count > 1;
  /** The progress bar is moving right now. */
  const running = autoplay && !userPaused && !hovered && !focused && visible && !pageHidden;

  return {
    rootRef,
    active,
    previous,
    dir,
    go,
    next,
    prev,
    autoplay,
    running,
    userPaused,
    togglePaused: () => setUserPaused((p) => !p),
    hoverProps: {
      onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && setHovered(true),
      onPointerLeave: () => setHovered(false),
      // Keyboard focus pauses (WCAG 2.2.2); a mouse click on an arrow does not.
      onFocus: (e: React.FocusEvent) => setFocused((e.target as HTMLElement).matches(":focus-visible")),
      onBlur: (e: React.FocusEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      },
    },
  };
}
