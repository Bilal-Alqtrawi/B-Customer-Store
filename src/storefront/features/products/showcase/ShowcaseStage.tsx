"use client";

import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeftIcon, ArrowRightIcon, HeartIcon, PauseIcon, PlayIcon } from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolid } from "@heroicons/react/24/solid";
import ProductImage from "@/storefront/ui/ProductImage";
import { Link } from "@/storefront/lib/router";
import { productName } from "@/storefront/lib/utils";
import { useWishlist } from "@/storefront/hooks/useWishlist";
import type { ProductView } from "@/storefront/types/commerce";
import type { ShowcaseDir } from "./useShowcase";

interface ShowcaseStageProps {
  products: ProductView[];
  active: number;
  previous: number | null;
  dir: ShowcaseDir;
  onNext: () => void;
  onPrev: () => void;
  autoplay: boolean;
  userPaused: boolean;
  onTogglePause: () => void;
}

const SWIPE_PX = 50;
const pad = (n: number) => String(n).padStart(2, "0");

const glassBtn =
  "bg-background/80 text-foreground hover:bg-ink hover:text-gold flex size-11 items-center justify-center rounded-full backdrop-blur-md transition-colors duration-300";

/** The arch "window": product photos wipe in, swipe or arrows to move. */
export default function ShowcaseStage({
  products,
  active,
  previous,
  dir,
  onNext,
  onPrev,
  autoplay,
  userPaused,
  onTogglePause,
}: Readonly<ShowcaseStageProps>) {
  const { t, i18n } = useTranslation();
  const rtl = i18n.language === "ar";
  const { wishlist, toggleWishlist, isToggling } = useWishlist();
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  const product = products[active];
  const isWishlisted = wishlist.some((item) => item.product_id === product.id);

  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    swiped.current = false;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) < SWIPE_PX) return;
    swiped.current = true;
    // Swiping toward the reading start brings the next product.
    if (dx < 0 !== rtl) onNext();
    else onPrev();
  };

  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none">
      {/* Ghost index number behind the arch */}
      <span
        aria-hidden
        key={`n-${active}`}
        className="sc-rise text-outline font-latin lining-nums pointer-events-none absolute -top-14 -end-4 z-0 text-[9rem] leading-none font-medium select-none sm:text-[12rem] lg:-end-10"
      >
        {pad(active + 1)}
      </span>

      {/* Offset outline arch, for depth */}
      <div
        aria-hidden
        className="border-gold/45 absolute inset-0 z-0 translate-x-3 translate-y-3 rounded-t-[999px] rounded-b-[1.75rem] border rtl:-translate-x-3"
      />

      <div
        className="sc-stage bg-surface relative z-10 aspect-[4/5] touch-pan-y overflow-hidden rounded-t-[999px] rounded-b-[1.75rem] shadow-[0_50px_90px_-40px_rgba(23,19,14,0.45)]"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (startX.current = null)}
      >
        {products.map((p, i) => {
          const state = i === active ? "active" : i === previous ? "previous" : "idle";
          return (
            <div key={p.id} className="sc-layer" data-state={state} data-dir={dir} aria-hidden={i !== active}>
              <ProductImage
                src={p.image}
                alt={i === active ? productName(p, i18n.language) : ""}
                fill
                draggable={false}
                sizes="(max-width: 1024px) 90vw, 40vw"
                priority={i === 0}
                className="sc-img object-cover"
              />
            </div>
          );
        })}

        <div className="from-ink/55 pointer-events-none absolute inset-x-0 bottom-0 z-20 h-2/5 bg-gradient-to-t to-transparent" />

        {product.stock === 0 && (
          <span className="bg-ink text-ivory absolute top-1/2 left-1/2 z-30 -translate-x-1/2 -translate-y-1/2 rounded-full px-5 py-2 text-xs font-bold tracking-[0.25em] uppercase rtl:tracking-normal">
            {t("products.outOfStock")}
          </span>
        )}

        {/* Whole photo opens the product (unless the gesture was a swipe). */}
        <Link
          to={`/products/${product.id}`}
          data-cursor="view"
          data-cursor-label={t("common.view")}
          aria-label={`${t("products.viewDetails")}: ${productName(product, i18n.language)}`}
          className="absolute inset-0 z-30"
          draggable={false}
          onClick={(e) => {
            if (swiped.current) e.preventDefault();
            swiped.current = false;
          }}
        />

        {/* Control bar */}
        <div className="absolute inset-x-4 bottom-4 z-40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2" data-cursor="none">
            <button type="button" onClick={onPrev} aria-label={t("products.previous")} className={glassBtn}>
              <ArrowLeftIcon className="size-4.5 rtl:rotate-180" />
            </button>
            <button type="button" onClick={onNext} aria-label={t("products.next")} className={glassBtn}>
              <ArrowRightIcon className="size-4.5 rtl:rotate-180" />
            </button>
            {autoplay && (
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={t(userPaused ? "home.showcasePlay" : "home.showcasePause")}
                aria-pressed={userPaused}
                className={glassBtn}
              >
                {userPaused ? <PlayIcon className="size-4" /> : <PauseIcon className="size-4" />}
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-ivory font-latin hidden text-sm tracking-[0.3em] lining-nums tabular-nums sm:inline" dir="ltr">
              {pad(active + 1)} <span className="text-gold">/</span> {pad(products.length)}
            </span>
            <button
              type="button"
              data-cursor="none"
              onClick={() =>
                toggleWishlist(product.id, {
                  onSuccess: (added: boolean) => toast.success(t(added ? "wishlist.added" : "wishlist.removed")),
                })
              }
              disabled={isToggling}
              aria-pressed={isWishlisted}
              aria-label={t("wishlist.toggle")}
              className={glassBtn}
            >
              {isWishlisted ? <HeartSolid className="text-primary size-4.5" /> : <HeartIcon className="size-4.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
