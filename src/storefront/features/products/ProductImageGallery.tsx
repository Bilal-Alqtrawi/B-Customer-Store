"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowsPointingOutIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import ProductImage from "@/storefront/ui/ProductImage";
import { cn } from "@/storefront/lib/utils";

const MAIN_SIZES = "(max-width: 1024px) 100vw, 50vw";

interface Props {
  images: string[];
  productName?: string;
  /** Jump to this image when it changes (e.g. the picked colour's photo). */
  focusIndex?: number | null;
}

/**
 * Amazon-style gallery. Desktop: vertical thumbnail rail (hover to preview),
 * zoom on hover, click to open the lightbox. Phones: native swipe carousel
 * with dots. Lightbox: arrows, Escape, swipe, thumbnail strip.
 */
export default function ProductImageGallery({ images, productName = "", focusIndex = null }: Readonly<Props>) {
  const { t } = useTranslation();
  const list = images.length ? images.slice(0, 4) : ["https://placehold.co/600x600"];
  const many = list.length > 1;

  const [active, setActive] = useState(0);
  const [lastFocus, setLastFocus] = useState<number | null>(null);
  if (focusIndex !== lastFocus) {
    setLastFocus(focusIndex);
    if (focusIndex !== null && focusIndex >= 0 && focusIndex < list.length) setActive(focusIndex);
  }
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  const alt = (i: number) =>
    many
      ? `${productName} — ${t("products.imageOf", { n: i + 1, total: list.length })}`
      : productName;

  const count = list.length;
  const go = (delta: number) => setActive((i) => (i + delta + count) % count);

  // Phone carousel: sync the active dot with the swipe position (RTL scrollLeft is negative).
  function onTrackScroll() {
    const el = trackRef.current;
    if (!el) return;
    const i = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    if (i !== active) setActive(i);
  }

  function scrollTrackTo(i: number) {
    const el = trackRef.current;
    const slide = el?.children[i] as HTMLElement | undefined;
    if (el && slide) el.scrollTo({ left: slide.offsetLeft - el.offsetLeft, behavior: "smooth" });
  }

  function onZoomMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  }

  return (
    <div>
      {/* ---------- Desktop: rail + stage ---------- */}
      <div className="hidden gap-4 lg:flex">
        {many && (
          <ul className="flex w-20 shrink-0 flex-col gap-3" aria-label={t("products.gallery")}>
            {list.map((src, i) => (
              <li key={src + i}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-label={t("products.imageOf", { n: i + 1, total: list.length })}
                  aria-current={active === i}
                  className={cn(
                    "relative block aspect-square w-full overflow-hidden rounded-xl border-2 bg-white transition-all",
                    active === i
                      ? "border-primary shadow-[0_0_0_3px_rgba(201,163,90,0.25)]"
                      : "border-line hover:border-gold",
                  )}
                >
                  <ProductImage src={src} alt="" fill sizes="80px" className="object-contain p-1.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div
          role="button"
          tabIndex={0}
          aria-label={t("products.openGallery")}
          onClick={() => setLightbox(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setLightbox(true);
            }
          }}
          onMouseMove={onZoomMove}
          onMouseLeave={() => setZoom(null)}
          className="group border-line relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl border bg-white"
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={active}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div
                className="relative size-full transition-transform duration-200 ease-out"
                style={
                  zoom
                    ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` }
                    : undefined
                }
              >
                <ProductImage
                  src={list[active]}
                  alt={alt(active)}
                  fill
                  priority={active === 0}
                  sizes={MAIN_SIZES}
                  className="object-contain p-6"
                />
              </div>
            </motion.div>
          </AnimatePresence>

          <span className="bg-background/90 text-foreground/70 pointer-events-none absolute end-4 bottom-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100">
            <ArrowsPointingOutIcon className="size-4" />
            {t("products.clickToExpand")}
          </span>
        </div>
      </div>

      {/* ---------- Phone/tablet: swipe carousel ---------- */}
      <div className="lg:hidden">
        <div
          ref={trackRef}
          onScroll={onTrackScroll}
          className="border-line flex snap-x snap-mandatory overflow-x-auto rounded-2xl border bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {list.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => {
                setActive(i);
                setLightbox(true);
              }}
              aria-label={t("products.openGallery")}
              className="relative aspect-square w-full shrink-0 snap-center"
            >
              <ProductImage
                src={src}
                alt={alt(i)}
                fill
                priority={i === 0}
                sizes={MAIN_SIZES}
                className="object-contain p-4"
              />
            </button>
          ))}
        </div>

        {many && (
          <div className="mt-3 flex justify-center gap-2">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => scrollTrackTo(i)}
                aria-label={t("products.imageOf", { n: i + 1, total: list.length })}
                aria-current={active === i}
                className={cn(
                  "h-2 rounded-full transition-all",
                  active === i ? "bg-primary w-6" : "bg-line w-2",
                )}
              />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {lightbox && (
          <Lightbox
            images={list}
            index={active}
            alt={alt}
            onIndex={(i) => {
              setActive(i);
              scrollTrackTo(i);
            }}
            onClose={() => {
              setLightbox(false);
              scrollTrackTo(active);
            }}
            go={go}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function Lightbox({
  images,
  index,
  alt,
  onIndex,
  onClose,
  go,
}: {
  images: string[];
  index: number;
  alt: (i: number) => string;
  onIndex: (i: number) => void;
  onClose: () => void;
  go: (delta: number) => void;
}) {
  const { t } = useTranslation();
  const touchX = useRef<number | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const many = images.length > 1;

  // RTL: "next" is to the left, so arrow keys and swipes flip.
  const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";

  // Latest callbacks for the key handler, so the mount effect runs once.
  const handlers = useRef({ onClose, go });
  useEffect(() => {
    handlers.current = { onClose, go };
  });

  useEffect(() => {
    const body = document.body;
    body.classList.add("modal-open");
    const prevOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      const { onClose, go } = handlers.current;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(rtl ? -1 : 1);
      if (e.key === "ArrowLeft") go(rtl ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      body.classList.remove("modal-open");
      body.style.overflow = prevOverflow;
      opener?.focus?.();
    };
  }, [rtl]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={t("products.gallery")}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex flex-col bg-[#100d0a]/95 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80">
        <span className="tabular-nums">{many && `${index + 1} / ${images.length}`}</span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label={t("products.closeGallery")}
          className="rounded-full p-2 text-white transition-colors hover:bg-white/10"
        >
          <XMarkIcon className="size-7" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center px-4"
        onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touchX.current == null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(dx) > 50) go((dx < 0 ? 1 : -1) * (rtl ? -1 : 1));
        }}
      >
        <motion.div
          key={index}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          className="relative size-full max-h-[78vh] max-w-5xl"
          onClick={(e) => e.stopPropagation()}
        >
          <ProductImage src={images[index]} alt={alt(index)} fill sizes="100vw" className="object-contain" />
        </motion.div>

        {many && (
          <>
            <NavButton side="start" label={t("products.previousImage")} onClick={() => go(-1)}>
              <ChevronLeftIcon className="size-6 rtl:rotate-180" />
            </NavButton>
            <NavButton side="end" label={t("products.nextImage")} onClick={() => go(1)}>
              <ChevronRightIcon className="size-6 rtl:rotate-180" />
            </NavButton>
          </>
        )}
      </div>

      {many && (
        <div className="flex justify-center gap-2 px-4 py-4" onClick={(e) => e.stopPropagation()}>
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => onIndex(i)}
              aria-label={t("products.imageOf", { n: i + 1, total: images.length })}
              aria-current={i === index}
              className={cn(
                "relative size-14 overflow-hidden rounded-lg border-2 bg-white transition sm:size-16",
                i === index ? "border-[#c9a35a]" : "border-transparent opacity-60 hover:opacity-100",
              )}
            >
              <ProductImage src={src} alt="" fill sizes="64px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}

function NavButton({
  side,
  label,
  onClick,
  children,
}: {
  side: "start" | "end";
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={cn(
        "absolute top-1/2 hidden -translate-y-1/2 rounded-full bg-white/90 p-3 text-[#100d0a] shadow-lg transition hover:bg-white sm:block",
        side === "start" ? "start-4" : "end-4",
      )}
    >
      {children}
    </button>
  );
}
