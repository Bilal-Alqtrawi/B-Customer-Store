import { Link } from "@/storefront/lib/router";
import ProductImage from "@/storefront/ui/ProductImage";
import CartQuantityControl from "../cart/CartQuantityControl";
import { useTranslation } from "react-i18next";
import { cardPrice, productCategoryLabel, productName, productSummary } from "@/storefront/lib/utils";

function HorizontalProductCard({ product }) {
  const { t, i18n } = useTranslation();
  const name = productName(product, i18n.language);
  return (
    <div className="group border-line/70 bg-popover flex h-full w-full items-center gap-4 rounded-[1.5rem] border p-4 shadow-[0_18px_40px_-28px_rgba(23,19,14,0.45)] transition-all duration-300 hover:shadow-[0_24px_50px_-24px_rgba(23,19,14,0.5)]">
      {/* الصورة */}
      <Link to={`/products/${product.id}`} className="w-1/3 flex-shrink-0">
        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gray-100">
          <ProductImage
            src={product.image}
            alt={name}
            fill
            sizes="(max-width: 640px) 33vw, 160px"
            className="object-contain p-2 transition-transform duration-500 group-hover:scale-110"
          />
        </div>
      </Link>

      {/* التفاصيل */}
      <div className="flex w-2/3 flex-col">
        <span className="mb-1 text-xs font-semibold text-gray-500 capitalize">
          {productCategoryLabel(product, i18n.language)}
        </span>
        <Link to={`/products/${product.id}`}>
          <h3 className="mb-2 line-clamp-2 font-bold text-gray-800">
            {name}
          </h3>
        </Link>
        <p className="mb-4 line-clamp-2 text-sm text-gray-600">
          {productSummary(product, i18n.language)}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <span className="text-xl font-extrabold text-foreground">
            {cardPrice(product, (price) => t("products.fromPrice", { price }))}
          </span>
          {/* Real add-to-cart (or "Choose options" for sizes/colours), not a link that looks like one. */}
          <CartQuantityControl product={product} size="sm" compact className="w-36" />
        </div>
      </div>
    </div>
  );
}

export default HorizontalProductCard;
