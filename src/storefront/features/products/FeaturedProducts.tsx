"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { useSectionT } from "@/storefront/providers/SectionContent";
import { Link } from "@/storefront/lib/router";
import { Reveal, SectionHeading } from "@/storefront/components/experience/Reveal";
import type { ProductView } from "@/storefront/types/commerce";
import { useFeaturedProducts } from "./useFeaturedProducts";
import { useShowcase } from "./showcase/useShowcase";
import ShowcaseStage from "./showcase/ShowcaseStage";
import ShowcaseDetails from "./showcase/ShowcaseDetails";
import ShowcaseIndex from "./showcase/ShowcaseIndex";

/**
 * Home "Featured products": an editorial showcase instead of a card slider.
 * One product at a time in an arch window (wipe + slow zoom), its story beside it,
 * and a numbered lookbook index whose gold line doubles as the autoplay timer.
 */
function Showcase({ products }: { products: ProductView[] }) {
  const { t } = useTranslation();
  const { rootRef, hoverProps, ...s } = useShowcase(products.length);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const rtl = document.documentElement.dir === "rtl";
    if (e.key === "ArrowRight") (rtl ? s.prev : s.next)();
    else if (e.key === "ArrowLeft") (rtl ? s.next : s.prev)();
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-roledescription="carousel"
      aria-label={t("home.showcaseLabel")}
      onKeyDown={onKeyDown}
      className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16 xl:gap-24"
      {...hoverProps}
    >
      <div className="lg:col-span-5">
        <ShowcaseStage
          products={products}
          active={s.active}
          previous={s.previous}
          dir={s.dir}
          onNext={s.next}
          onPrev={s.prev}
          autoplay={s.autoplay}
          userPaused={s.userPaused}
          onTogglePause={s.togglePaused}
        />
      </div>

      <div className="min-w-0 lg:col-span-7">
        <ShowcaseDetails product={products[s.active]} announce={!s.running} />
        <ShowcaseIndex
          products={products}
          active={s.active}
          onSelect={s.go}
          autoplay={s.autoplay}
          running={s.running}
          onElapsed={s.next}
        />
      </div>
    </div>
  );
}

function FeaturedProducts() {
  const t = useSectionT();
  const { isLoading, data: products, error } = useFeaturedProducts(8);

  // Hide the whole section when there is nothing to feature.
  if (error || (!isLoading && !products?.length)) return null;

  return (
    <section className="bg-canvas relative overflow-hidden py-24 sm:py-28">
      {/* Soft gold light behind the stage */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/3 -start-40 size-[38rem] rounded-full bg-[radial-gradient(circle,color-mix(in_oklab,var(--color-gold)_22%,transparent),transparent_65%)]"
      />

      <div className="relative container mx-auto px-6 lg:px-8">
        <div className="mb-16 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end lg:mb-20">
          <SectionHeading align="start" eyebrow={t("home.bestChoices")} title={t("home.featuredProducts")} />
          <Reveal delay={0.2}>
            <Link
              to="/products"
              className="group text-foreground hover:text-primary inline-flex items-center gap-3 text-sm font-bold tracking-[0.2em] uppercase transition-colors rtl:tracking-normal"
            >
              {t("home.exploreAll")}
              <span className="border-foreground/20 group-hover:border-primary group-hover:bg-primary group-hover:text-ivory flex size-11 items-center justify-center rounded-full border transition-all duration-500">
                <ArrowRightIcon className="size-4 rtl:rotate-180" />
              </span>
            </Link>
          </Reveal>
        </div>

        {isLoading || !products ? (
          <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-16">
            <div className="bg-surface mx-auto aspect-[4/5] w-full max-w-md animate-pulse rounded-t-[999px] rounded-b-[1.75rem] lg:col-span-5 lg:max-w-none" />
            <div className="space-y-5 lg:col-span-7">
              <div className="bg-surface h-3 w-32 animate-pulse rounded-full" />
              <div className="bg-surface h-14 w-3/4 animate-pulse rounded-2xl" />
              <div className="bg-surface h-4 w-full max-w-xl animate-pulse rounded-full" />
              <div className="bg-surface h-14 w-60 animate-pulse rounded-full" />
            </div>
          </div>
        ) : (
          <Reveal y={60}>
            <Showcase products={products} />
          </Reveal>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
