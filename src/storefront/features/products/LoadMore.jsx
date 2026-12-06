"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

/**
 * End-of-list trigger: calls `onMore` when it comes within ~1.5 screens of the viewport, so the
 * next batch is ready before the user gets there. The button is the fallback (keyboard, no IO).
 */
export default function LoadMore({ onMore, remaining }) {
  const { t } = useTranslation();
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && onMore(), {
      rootMargin: "0px 0px 150% 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [onMore]);

  return (
    <div ref={ref} className="mt-10 flex justify-center">
      <button
        type="button"
        onClick={onMore}
        className="border-line hover:border-gold rounded-full border px-8 py-3 text-sm font-semibold transition-colors"
      >
        {t("products.showMore", { count: remaining })}
      </button>
    </div>
  );
}
