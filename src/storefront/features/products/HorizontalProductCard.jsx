import { Link } from "@/storefront/lib/router";
import ProductImage from "@/storefront/ui/ProductImage";
import { ShoppingCartIcon } from "@heroicons/react/24/outline";
import Button from "../../ui/Button";
import { useTranslation } from "react-i18next";
import { formatPrice, productCategoryLabel, productName, productSummary } from "@/storefront/lib/utils";

function HorizontalProductCard({ product }) {
  const { i18n } = useTranslation();
  const name = productName(product, i18n.language);
  return (
    <div className="group flex h-full w-full items-center gap-4 rounded-xl bg-white p-4 shadow-md transition-all duration-300 hover:shadow-xl">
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
        <div className="mt-auto flex items-center justify-between">
          <span className="text-xl font-extrabold text-foreground">
            {formatPrice(product.price)}
          </span>
          <Button as="Link" to={`/products/${product.id}`} size="md" aria-label={name}>
            <ShoppingCartIcon className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default HorizontalProductCard;
