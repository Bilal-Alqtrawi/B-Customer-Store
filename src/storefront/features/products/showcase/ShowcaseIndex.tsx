"use client";

import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import ProductImage from "@/storefront/ui/ProductImage";
import { cardPrice, cn, productName } from "@/storefront/lib/utils";
import type { ProductView } from "@/storefront/types/commerce";
import { SHOWCASE_INTERVAL_MS } from "./useShowcase";

interface ShowcaseIndexProps {
  products: ProductView[];
  active: number;
  onSelect: (index: number) => void;
  autoplay: boolean;
  running: boolean;
  onElapsed: () => void;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Gold line under the active entry. While autoplay runs it fills up and then moves on. */
function Progress({ autoplay, running, onElapsed }: Pick<ShowcaseIndexProps, "autoplay" | "running" | "onElapsed">) {
  if (!autoplay) return <span className="bg-gold absolute inset-x-0 bottom-0 h-px" />;
  return (
    <span
      className="sc-progress bg-gold absolute inset-x-0 bottom-0 h-px"
      style={{
        animationDuration: `${SHOWCASE_INTERVAL_MS}ms`,
        animationPlayState: running ? "running" : "paused",
      }}
      onAnimationEnd={onElapsed}
    />
  );
}

/**
 * Lookbook index of the featured products: a numbered two-column list on large
 * screens, a strip of small arches on phones. Both select the product on stage.
 */
export default function ShowcaseIndex({ products, active, onSelect, autoplay, running, onElapsed }: ShowcaseIndexProps) {
  const { t, i18n } = useTranslation();
  const stripRef = useRef<HTMLDivElement>(null);

  // Keep the active thumbnail in view on phones (scroll the strip only, never the page).
  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.children[active] as HTMLElement | undefined;
    if (!strip || !thumb || strip.offsetParent === null) return;
    const left = thumb.offsetLeft - strip.clientWidth / 2 + thumb.clientWidth / 2;
    strip.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  const progress = (i: number) =>
    i === active && <Progress key={active} autoplay={autoplay} running={running} onElapsed={onElapsed} />;

  return (
    <>
      {/* Large screens: numbered list */}
      <ol className="border-line mt-12 hidden grid-cols-2 gap-x-10 border-t pt-2 lg:grid">
        {products.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onSelect(i)}
              aria-current={i === active}
              className="group border-line/70 relative flex w-full items-center gap-4 border-b py-3 text-start"
            >
              <span className="text-gold font-latin w-6 text-sm lining-nums tabular-nums">{pad(i + 1)}</span>
              <span className="bg-surface relative size-11 shrink-0 overflow-hidden rounded-t-full rounded-b-md">
                <ProductImage
                  src={p.image}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm transition-colors duration-500",
                  i === active ? "text-foreground font-semibold" : "text-muted group-hover:text-foreground",
                )}
              >
                {productName(p, i18n.language)}
              </span>
              <span className="text-muted text-xs tabular-nums">
                {cardPrice(p, (price) => t("products.fromPrice", { price }))}
              </span>
              {progress(i)}
            </button>
          </li>
        ))}
      </ol>

      {/* Phones and tablets: arch thumbnails */}
      <div
        ref={stripRef}
        className="-mx-6 mt-10 flex snap-x gap-3 overflow-x-auto px-6 pb-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
      >
        {products.map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(i)}
            aria-current={i === active}
            aria-label={productName(p, i18n.language)}
            className="relative shrink-0 snap-center pb-2.5"
          >
            <span
              className={cn(
                "bg-surface relative block h-20 w-16 overflow-hidden rounded-t-full rounded-b-lg transition-all duration-500",
                i === active ? "ring-gold ring-2 ring-offset-2 ring-offset-canvas" : "opacity-60",
              )}
            >
              <ProductImage src={p.image} alt="" fill sizes="64px" className="object-cover" />
            </span>
            {progress(i)}
          </button>
        ))}
      </div>
    </>
  );
}
