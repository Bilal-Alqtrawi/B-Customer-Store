import { HeartIcon } from "@heroicons/react/24/outline";
import ProductImage from "@/storefront/ui/ProductImage";
import { HeartIcon as HeartSolid, StarIcon } from "@heroicons/react/24/solid";
import { memo } from "react";
import ProductModal from "../../ui/ProductModal";
import ProductDetailsContent from "./ProductDetailsContent";
import { Link } from "@/storefront/lib/router";
import { useWishlist } from "@/storefront/hooks/useWishlist";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { cardPrice, productCategoryLabel, productName, productSummary } from "@/storefront/lib/utils";
import CartQuantityControl from "../cart/CartQuantityControl";
import type { ProductView } from "@/storefront/types/commerce";

interface ProductItemProps {
  product: ProductView;
}

const LOW_STOCK = 5;

function ProductItem({ product }: Readonly<ProductItemProps>) {
  const { wishlist, toggleWishlist, isToggling } = useWishlist();
  const { t, i18n } = useTranslation();

  const isWishlisted = wishlist.some((item) => item.product_id === product?.id);
  const category = productCategoryLabel(product, i18n.language) || t("products.general");
  const name = productName(product, i18n.language);
  const summary = productSummary(product, i18n.language);
  const lowStock = product.stock > 0 && product.stock <= LOW_STOCK;

  return (
    <ProductModal>
      <article className="group bg-popover ring-line hover:ring-gold/60 relative flex h-full flex-col overflow-hidden rounded-[1.75rem] ring-1 transition-all duration-700 ease-luxe hover:-translate-y-1.5 hover:shadow-[0_40px_80px_-30px_rgba(23,19,14,0.35)]">
        <ProductModal.Open opens="product-details">
          <div
            data-cursor="view"
            data-cursor-label={t("common.view")}
            className="bg-canvas relative m-2 aspect-[4/5] cursor-pointer overflow-hidden rounded-[1.4rem]"
          >
            <ProductImage
              src={product.image}
              alt={name}
              fill
              sizes="(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 25vw"
              className={`object-cover transition-all duration-[1.4s] ease-luxe group-hover:scale-110 ${
                product.images?.[1] ? "[@media(hover:hover)]:group-hover:opacity-0" : ""
              }`}
            />
            {product.images?.[1] && (
              <ProductImage
                src={product.images[1]}
                alt=""
                fill
                sizes="(max-width: 640px) 90vw, (max-width: 1024px) 50vw, 25vw"
                // Hover-only photo: hidden (so never downloaded, it is lazy) on touch screens.
                className="hidden object-cover opacity-0 transition-all duration-[1.4s] ease-luxe group-hover:scale-105 group-hover:opacity-100 [@media(hover:hover)]:block"
              />
            )}
            <div className="from-ink/40 absolute inset-0 bg-gradient-to-t via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100" />

            <span className="bg-background/95 text-primary absolute start-3 top-3 max-w-[calc(100%-4.5rem)] truncate rounded-full px-3 py-1 text-[0.65rem] font-bold tracking-[0.2em] uppercase rtl:text-xs rtl:tracking-normal">
              {category}
            </span>

            {product.stock === 0 && (
              <div className="bg-background/70 absolute inset-0 flex items-center justify-center">
                <span className="bg-ink text-ivory rounded-full px-4 py-1.5 text-xs font-bold tracking-[0.25em] uppercase rtl:tracking-normal">
                  {t("products.outOfStock")}
                </span>
              </div>
            )}

            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleWishlist(product.id, {
                  onSuccess: (added) =>
                    toast.success(t(added ? "wishlist.added" : "wishlist.removed")),
                });
              }}
              disabled={isToggling}
              aria-pressed={isWishlisted}
              aria-label={t("wishlist.toggle")}
              className="bg-background/95 hover:bg-ink absolute end-3 top-3 rounded-full p-2.5 transition-all duration-500 hover:scale-110 [&:hover_svg]:text-gold"
            >
              {isWishlisted ? (
                <HeartSolid className="text-primary size-4.5" />
              ) : (
                <HeartIcon className="text-foreground size-4.5" />
              )}
            </button>

          </div>
        </ProductModal.Open>

        <div className="flex flex-1 flex-col px-5 pt-3 pb-5">
          <Link to={`/products/${product.id}`}>
            <h3 className="font-display text-foreground group-hover:text-primary line-clamp-1 text-2xl font-medium transition-colors duration-500">
              {name}
            </h3>
          </Link>

          {product.reviewCount > 0 && (
            <div className="mt-1 flex items-center gap-1.5 text-xs">
              <span className="flex" aria-hidden>
                {[1, 2, 3, 4, 5].map((i) => (
                  <StarIcon
                    key={i}
                    className={i <= Math.round(product.rating) ? "text-gold size-3.5" : "text-line size-3.5"}
                  />
                ))}
              </span>
              <span className="text-muted">
                {product.rating.toFixed(1)} ({product.reviewCount})
              </span>
            </div>
          )}

          <p className="text-muted mt-1 line-clamp-2 text-sm leading-relaxed">{summary}</p>

          <div className="mt-auto pt-4">
            <div className="mb-3 flex items-end justify-between gap-2">
              <span className="text-foreground text-xl font-bold tracking-wide">
                {cardPrice(product, (price) => t("products.fromPrice", { price }))}
              </span>
              {product.stock > 0 && (
                <span
                  className={
                    lowStock
                      ? "text-[0.7rem] font-semibold text-red-700"
                      : "text-[0.7rem] font-semibold text-emerald-700"
                  }
                >
                  {lowStock
                    ? t("products.lowStock", { count: product.stock })
                    : t("products.inStockShort")}
                </span>
              )}
            </div>
            <CartQuantityControl product={product} size="sm" className="w-full" />
          </div>
        </div>
      </article>

      <ProductModal.Window name="product-details">
        <ProductDetailsContent product={product} />
      </ProductModal.Window>
    </ProductModal>
  );
}

export default memo(ProductItem);
