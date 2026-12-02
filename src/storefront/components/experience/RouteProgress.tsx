"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { BrandMark } from "@/storefront/ui/Logo";

/** Fired by the router shim (`useNavigate`) before programmatic navigation. */
export const NAV_START_EVENT = "bc:navstart";

type Phase = "idle" | "loading" | "done";

const GOLD = "linear-gradient(90deg, #8f6526, #e3c98f 55%, #c9a35a)";
const SAFETY_MS = 12_000;
const BADGE_DELAY_MS = 450;

/** Is this click an in-app navigation to another URL? */
function isInternalNavigation(e: MouseEvent): boolean {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
  if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return false;
  const url = new URL(a.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  // Same page (or only a hash change): nothing to load.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

function Progress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const key = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [phase, setPhase] = useState<Phase>("idle");
  const [showBadge, setShowBadge] = useState(false);
  const [lastKey, setLastKey] = useState(key);

  // URL changed: the new page has rendered (adjust state during render, no effect).
  if (key !== lastKey) {
    setLastKey(key);
    if (phase === "loading") {
      setPhase("done");
      setShowBadge(false);
    }
  }

  // Page the user is on (path + query), to ignore hash-only history changes.
  const pageRef = useRef("");
  useEffect(() => {
    pageRef.current = window.location.pathname + window.location.search;
  }, [key]);

  // Start on link clicks, back/forward and programmatic navigation.
  useEffect(() => {
    const start = () => setPhase("loading");
    const onClick = (e: MouseEvent) => {
      if (isInternalNavigation(e)) start();
    };
    // Chrome fires popstate for in-page #anchor jumps too: skip those.
    const onPopState = () => {
      if (window.location.pathname + window.location.search !== pageRef.current) start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    window.addEventListener(NAV_START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener(NAV_START_EVENT, start);
    };
  }, []);

  // Badge only for slow loads; safety stop if a navigation never lands (e.g. prevented click).
  useEffect(() => {
    if (phase === "loading") {
      const badge = setTimeout(() => setShowBadge(true), BADGE_DELAY_MS);
      const safety = setTimeout(() => {
        setPhase("done");
        setShowBadge(false);
      }, SAFETY_MS);
      return () => {
        clearTimeout(badge);
        clearTimeout(safety);
      };
    }
    if (phase === "done") {
      const reset = setTimeout(() => setPhase("idle"), 450);
      return () => clearTimeout(reset);
    }
  }, [phase]);

  return (
    <>
      <AnimatePresence>
        {phase !== "idle" && (
          <motion.div
            key="bar"
            aria-hidden="true"
            style={{
              position: "fixed",
              insetInline: 0,
              top: 0,
              height: 3,
              zIndex: 300,
              pointerEvents: "none",
              transformOrigin: "var(--rp-origin, left)",
              background: GOLD,
              boxShadow: "0 0 12px rgba(201,163,90,0.7)",
            }}
            initial={{ scaleX: 0, opacity: 1 }}
            animate={
              phase === "loading"
                ? { scaleX: [0, 0.35, 0.7, 0.88], transition: { duration: 6, times: [0, 0.08, 0.4, 1], ease: "easeOut" } }
                : { scaleX: 1, opacity: 0, transition: { scaleX: { duration: 0.2 }, opacity: { duration: 0.3, delay: 0.15 } } }
            }
            exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showBadge && phase === "loading" && (
          <motion.div
            key="badge"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            style={{
              position: "fixed",
              bottom: 24,
              left: 0,
              right: 0,
              zIndex: 300,
              display: "flex",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                borderRadius: 999,
                padding: "8px 20px 8px 8px",
                background: "#100d0a",
                border: "1px solid rgba(201,163,90,0.35)",
                color: "#fbf8f2",
                boxShadow: "0 25px 50px -12px rgba(0,0,0,0.45)",
              }}
            >
              <motion.span
                style={{
                  display: "flex",
                  width: 36,
                  height: 36,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  background: "rgba(201,163,90,0.12)",
                }}
                animate={{ scale: [1, 1.08, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <span style={{ display: "block", width: 16 }}>
                  <BrandMark />
                </span>
              </motion.span>
              <span style={{ display: "inline-flex" }}>
                <span
                  style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
                >
                  Loading
                </span>
                <span aria-hidden="true" style={{ display: "inline-flex", gap: 4 }}>
                  {[0, 1, 2].map((i) => (
                    <motion.span
                      key={i}
                      style={{ display: "inline-block", width: 6, height: 6, borderRadius: 999, background: "#c9a35a" }}
                      animate={{ opacity: [0.25, 1, 0.25] }}
                      transition={{ duration: 1, repeat: Infinity, delay: i * 0.18 }}
                    />
                  ))}
                </span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Navigation feedback between pages: a gold progress line at the top, plus a small
 * brand badge when a page takes longer than ~0.5s (slow server render, or dev compile).
 * Inline styles only, so it works in both the store and the admin (separate CSS).
 */
export default function RouteProgress() {
  return (
    <Suspense fallback={null}>
      <Progress />
    </Suspense>
  );
}
