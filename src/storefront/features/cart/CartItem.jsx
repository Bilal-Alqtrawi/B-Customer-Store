"use client";

import { Link } from "@/storefront/lib/router";
import ProductImage from "@/storefront/ui/ProductImage";
import { motion as Motion } from "motion/react";
import { useTranslation } from "react-i18next";
import { formatPrice, productCategoryLabel, productName } from "@/storefront/lib/utils";
import { variantLabel } from "@/storefront/lib/variants";
import CartQuantityControl from "./CartQuantityControl";

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -50, transition: { duration: 0.3 } },
};

/** One cart line (`CartItem` from the cart Server Action: `product`, `unit_price`, `subtotal`). */
function CartItem({ item }) {
  const { t, i18n } = useTranslation();
  const product = item.product;
  if (!product) return null;

  const category = productCategoryLabel(product, i18n.language);
  const name = productName(product, i18n.language);
  const variant = item.variant_id ? product.variants?.find((v) => v.id === item.variant_id) : null;
  const stock = variant ? variant.stock : product.stock;

  return (
    <Motion.div
      layout
      variants={itemVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      className="border-line flex items-start gap-4 border-b py-6 last:border-b-0 sm:gap-6"
    >
      <Link to={`/products/${item.product_id}`} className="w-24 shrink-0 sm:w-32">
        <div className="bg-canvas relative aspect-square w-full overflow-hidden rounded-2xl">
          <ProductImage src={product.image} alt={name} fill sizes="128px" className="object-cover" />
        </div>
      </Link>

      <div className="flex min-w-0 grow flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            {category && (
              <span className="text-primary text-[0.65rem] font-bold tracking-[0.2em] uppercase rtl:text-xs rtl:tracking-normal">
                {category}
              </span>
            )}
            <Link
              to={`/products/${item.product_id}`}
              className="font-display text-foreground hover:text-primary block truncate text-xl font-medium transition-colors"
            >
              {name}
            </Link>
            {item.variant_values?.length > 0 && (
              <p className="text-foreground/80 mt-0.5 text-sm font-semibold">
                {variantLabel(product.options ?? [], item.variant_values, i18n.language)}
              </p>
            )}
            <p className="text-muted mt-0.5 text-sm">
              {formatPrice(item.unit_price)} × {item.quantity}
            </p>
          </div>
          <p className="text-foreground text-lg font-bold whitespace-nowrap">{formatPrice(item.subtotal)}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <CartQuantityControl product={product} variantId={item.variant_id} size="sm" className="w-40" />
          {stock > 0 && stock <= 5 && (
            <span className="text-xs font-semibold text-red-700">
              {t("products.lowStock", { count: stock })}
            </span>
          )}
        </div>
      </div>
    </Motion.div>
  );
}

export default CartItem;
