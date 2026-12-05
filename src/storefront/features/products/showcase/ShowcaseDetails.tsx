"use client";

import { useTranslation } from "react-i18next";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";
import { StarIcon } from "@heroicons/react/24/solid";
import { Link } from "@/storefront/lib/router";
import { cardPrice, productCategoryLabel, productName, productSummary } from "@/storefront/lib/utils";
import CartQuantityControl from "../../cart/CartQuantityControl";
import type { ProductView } from "@/storefront/types/commerce";

const LOW_STOCK = 5;

/** Text side of the showcase. Re-keyed per product so every line rises in again. */
export default function ShowcaseDetails({ product, announce }: { product: ProductView; announce: boolean }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const category = productCategoryLabel(product, lang) || t("products.general");
  const lowStock = product.stock > 0 && product.stock <= LOW_STOCK;

  return (
    <div key={product.id} aria-live={announce ? "polite" : "off"} className="flex flex-col items-start">
      <div className="sc-rise flex flex-wrap items-center gap-x-5 gap-y-2" style={{ "--i": 0 } as React.CSSProperties}>
        <span className="text-primary flex items-center gap-3 text-xs font-semibold tracking-[0.3em] uppercase rtl:text-sm rtl:tracking-normal">
          <span className="bg-gold h-px w-8" />
          {category}
        </span>
        {product.reviewCount > 0 && (
          <span className="text-muted flex items-center gap-1.5 text-xs">
            <StarIcon className="text-gold size-3.5" aria-hidden />
            {product.rating.toFixed(1)} · {product.reviewCount}
          </span>
        )}
      </div>

      <h3 className="sc-mask font-display text-foreground mt-5 text-4xl leading-[1.08] font-medium sm:text-5xl xl:text-6xl">
        <span>
          <Link to={`/products/${product.id}`} className="hover:text-primary transition-colors duration-500">
            {productName(product, lang)}
          </Link>
        </span>
      </h3>

      {productSummary(product, lang) && (
        <p
          className="sc-rise text-muted mt-5 line-clamp-3 max-w-xl text-base leading-relaxed"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {productSummary(product, lang)}
        </p>
      )}

      <div className="sc-rise mt-7 flex items-baseline gap-4" style={{ "--i": 3 } as React.CSSProperties}>
        <span className="text-foreground text-3xl font-bold tracking-wide sm:text-4xl">
          {cardPrice(product, (price) => t("products.fromPrice", { price }))}
        </span>
        {product.stock > 0 && (
          <span className={lowStock ? "text-xs font-semibold text-red-700" : "text-xs font-semibold text-emerald-700"}>
            {lowStock ? t("products.lowStock", { count: product.stock }) : t("products.inStockShort")}
          </span>
        )}
      </div>

      <div
        className="sc-rise mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
        style={{ "--i": 4 } as React.CSSProperties}
      >
        <CartQuantityControl product={product} size="lg" className="w-full sm:w-60" />
        <Link
          to={`/products/${product.id}`}
          className="group border-foreground/20 text-foreground hover:border-ink hover:bg-ink hover:text-ivory inline-flex h-14 items-center justify-center gap-2 rounded-full border px-7 text-sm font-semibold transition-colors duration-500"
        >
          {t("products.viewDetails")}
          <ArrowUpRightIcon className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
        </Link>
      </div>
    </div>
  );
}
