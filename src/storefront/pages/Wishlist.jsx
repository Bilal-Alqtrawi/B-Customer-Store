"use client";

import { HeartIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { useWishlist } from "@/storefront/hooks/useWishlist";
import ProductItem from "@/storefront/features/products/ProductItem";
import Loading from "@/storefront/ui/Loading";
import NoResult from "@/storefront/ui/NoResult";

/** Saved products, shown with the same card as the catalogue (heart removes, stepper edits the cart). */
export default function Wishlist() {
  const { t } = useTranslation();
  const { wishlist, isLoading } = useWishlist();

  if (isLoading) return <Loading count={4} />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-line mb-10 flex items-end justify-between gap-4 border-b pb-6">
        <div className="flex items-center gap-3">
          <HeartIcon className="text-primary size-8" />
          <h1 className="text-4xl font-medium">{t("wishlist.title")}</h1>
        </div>
        <span className="text-muted text-sm">
          {wishlist.length} {t(wishlist.length === 1 ? "cart.item" : "cart.items")}
        </span>
      </div>

      {wishlist.length === 0 ? (
        <NoResult message={t("wishlist.empty")} />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {wishlist.map((item) => (item.product ? <ProductItem key={item.id} product={item.product} /> : null))}
        </div>
      )}
    </div>
  );
}
