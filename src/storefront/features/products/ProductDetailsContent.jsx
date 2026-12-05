"use client";

import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { StarIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";
import ProductImage from "@/storefront/ui/ProductImage";
import { Link } from "@/storefront/lib/router";
import { cardPrice, productCategoryLabel, productName, productSummary } from "@/storefront/lib/utils";
import CartQuantityControl from "../cart/CartQuantityControl";

const LOW_STOCK = 5;

/** Quick-view content shown in the product card modal. */
export default function ProductDetailsContent({ product, onCloseModal = undefined }) {
  const { t, i18n } = useTranslation();
  const category = productCategoryLabel(product, i18n.language) || t("products.general");
  const name = productName(product, i18n.language);
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= LOW_STOCK;

  return (
    <div className="grid gap-6 pt-2 md:grid-cols-2 md:gap-8 md:pt-6">
      <div className="bg-canvas relative aspect-square w-full overflow-hidden rounded-2xl">
        <ProductImage
          src={product.image}
          alt={name}
          fill
          sizes="(max-width: 768px) 90vw, 420px"
          className="object-cover"
        />
        {outOfStock && (
          <div className="bg-background/60 absolute inset-0 flex items-center justify-center backdrop-blur-sm">
            <span className="bg-ink text-ivory rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.25em] uppercase rtl:tracking-normal">
              {t("products.outOfStock")}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col md:pt-8">
        <span className="bg-gold/15 text-primary w-fit rounded-full px-3 py-1 text-[0.7rem] font-bold tracking-[0.2em] uppercase rtl:tracking-normal">
          {category}
        </span>

        <Link to={`/products/${product.id}`} onClick={onCloseModal}>
          <h3 className="font-display text-foreground hover:text-primary mt-3 text-3xl leading-tight font-medium transition-colors">
            {name}
          </h3>
        </Link>

        {product.reviewCount > 0 && (
          <div className="mt-2 flex items-center gap-1.5 text-sm">
            <span className="flex" aria-hidden>
              {[1, 2, 3, 4, 5].map((i) => (
                <StarIcon
                  key={i}
                  className={i <= Math.round(product.rating) ? "text-gold size-4" : "text-line size-4"}
                />
              ))}
            </span>
            <span className="text-muted">
              {product.rating.toFixed(1)} ({product.reviewCount})
            </span>
          </div>
        )}

        <p className="text-foreground mt-4 text-3xl font-bold">{cardPrice(product, (price) => t("products.fromPrice", { price }))}</p>

        {!outOfStock && (
          <p className={lowStock ? "mt-1 text-sm font-semibold text-red-700" : "mt-1 text-sm font-semibold text-emerald-700"}>
            {lowStock ? t("products.lowStock", { count: product.stock }) : t("products.inStockShort")}
          </p>
        )}

        <p className="text-muted mt-4 line-clamp-4 text-base leading-relaxed">
          {productSummary(product, i18n.language) || t("products.noDescription")}
        </p>

        <div className="mt-auto space-y-3 pt-6">
          <CartQuantityControl product={product} size="lg" className="w-full" />
          <Link
            to={`/products/${product.id}`}
            onClick={onCloseModal}
            className="text-primary hover:text-foreground flex items-center justify-center gap-2 text-sm font-semibold transition-colors"
          >
            {t("products.viewFullDetails")}
            <ArrowRightIcon className="size-4 rtl:rotate-180" />
          </Link>
        </div>
      </div>
    </div>
  );
}
