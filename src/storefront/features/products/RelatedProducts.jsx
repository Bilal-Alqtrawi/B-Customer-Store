"use client";

import { useTranslation } from "react-i18next";
import Button from "../../ui/Button";
import Loading from "../../ui/Loading";
import ProductItem from "./ProductItem";
import { useProducts } from "./useProducts";

/** Up to 4 other products from the same category. */
function RelatedProducts({ currentProductId, categorySlug, categoryName }) {
  const { t } = useTranslation();
  const { data: products = [], isLoading } = useProducts(
    categorySlug ? { category: categorySlug } : { category: "all" },
  );

  const related = products
    .filter((product) => product.id !== currentProductId)
    .slice(0, 4);

  if (!isLoading && related.length === 0) return null;

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6">
      <div className="mb-8 text-center md:text-start">
        <h2 className="text-2xl font-bold text-gray-800">
          {t("products.youMightAlsoLike")}
        </h2>
        {categorySlug && (
          <p className="mt-1 text-gray-600">
            {t("products.similarIn", { category: categoryName })}
          </p>
        )}
      </div>

      {isLoading ? (
        <Loading count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((product) => (
            <ProductItem key={product.id} product={product} />
          ))}
        </div>
      )}

      {categorySlug && (
        <div className="mt-8 text-center">
          <Button
            as="Link"
            to={`/products?category=${categorySlug}`}
            variant="secondary"
          >
            {t("products.viewAllIn", { category: categoryName })}
          </Button>
        </div>
      )}
    </section>
  );
}

export default RelatedProducts;
