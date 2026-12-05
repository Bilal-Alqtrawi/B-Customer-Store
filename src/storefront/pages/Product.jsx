"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { motion } from "motion/react";
import {
  ArrowLeftIcon,
  HeartIcon,
  ShareIcon,
  StarIcon,
  ShoppingCartIcon,
  TruckIcon,
  ShieldCheckIcon,
  ArrowsRightLeftIcon,
} from "@heroicons/react/24/outline";
import { HeartIcon as HeartSolidIcon } from "@heroicons/react/24/solid";
import { Link, useNavigate } from "@/storefront/lib/router";
import {
  formatPrice,
  productCategoryLabel,
  productDetails,
  productName,
  productSummary,
} from "@/storefront/lib/utils";
import { getPricing } from "@/storefront/lib/pricing";
import { useWishlist } from "@/storefront/hooks/useWishlist";
import Button from "../ui/Button";
import SpinnerFullPage from "../ui/SpinnerFullPage";
import NotFoundPage from "./NotFoundPage";
import { useProduct } from "../features/products/useProduct";
import { useCart } from "../features/cart/useCart";
import { useAddItem } from "../features/cart/useAddItem";
import { useUpdateQuantity } from "../features/cart/useUpdateQunatity";
import ProductImageGallery from "../features/products/ProductImageGallery";
import ProductDescription from "../features/products/ProductDescription";
import RelatedProducts from "../features/products/RelatedProducts";
import VariantPicker from "../features/products/VariantPicker";
import { useCartAddedFeedback } from "../features/cart/useCartAddedFeedback";
import { variantLabel } from "@/storefront/lib/variants";
import { findVariant, priceRange } from "@/storefront/lib/variants";

function Product({ productId }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { data: product, isLoading, error } = useProduct(productId);
  const { data: cart = [] } = useCart();
  const { addProductInCart, isPending } = useAddItem();
  const { updateItemQuantity, isUpdating } = useUpdateQuantity();
  const { wishlist, toggleWishlist, isToggling } = useWishlist();
  const cartAdded = useCartAddedFeedback();

  const [selectedQuantity, setSelectedQuantity] = useState(1);

  // Sizes/colours: one picked value per option. Options with a single value are pre-picked.
  const [selection, setSelection] = useState([]);
  const [selectionFor, setSelectionFor] = useState(null);
  const [showOptionErrors, setShowOptionErrors] = useState(false);
  if (product && selectionFor !== product.id) {
    setSelectionFor(product.id);
    setSelection(product.options.map((o) => (o.values.length === 1 ? o.values[0].id : undefined)));
    setShowOptionErrors(false);
  }
  const variant = product?.hasVariants ? findVariant(product.variants, selection) : undefined;
  const needsChoice = Boolean(product?.hasVariants && !variant);
  /** Stock of what would be added: the variant, or the product itself. */
  const stock = product?.hasVariants ? (variant?.stock ?? 0) : (product?.stock ?? 0);
  const lineId = variant ? `${product?.id}:${variant.id}` : product?.id;

  const cartItem = cart.find((item) => item.id === lineId);
  const isWishlisted = wishlist.some((item) => item.product_id === product?.id);
  const isBusy = isPending || isUpdating;

  function addToCart(onSuccess) {
    if (needsChoice) {
      setShowOptionErrors(true);
      toast.error(t("products.chooseOptionsFirst"));
      return;
    }
    const options = {
      onSuccess: () => {
        setSelectedQuantity(1);
        const label = productName(product, i18n.language);
        cartAdded(variant ? `${label} · ${variantLabel(product.options, variant.values, i18n.language)}` : label);
        onSuccess?.();
      },
    };
    if (cartItem) {
      updateItemQuantity(
        {
          cartItemId: cartItem.id,
          quantity: Math.min(cartItem.quantity + selectedQuantity, stock),
        },
        options,
      );
    } else {
      addProductInCart({ productId: product.id, quantity: selectedQuantity, variantId: variant?.id ?? null }, options);
    }
  }

  function handleToggleWishlist() {
    toggleWishlist(product.id, {
      onSuccess: (added) =>
        toast.success(t(added ? "wishlist.added" : "wishlist.removed")),
    });
  }

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: productName(product, i18n.language), url });
      } catch {
        /* user cancelled */
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.success(t("products.linkCopied"));
    }
  }

  if (isLoading) return <SpinnerFullPage />;
  if (error || !product)
    return (
      <NotFoundPage
        title={t("notFound.productTitle")}
        message={t("notFound.productMessage")}
        linkTo="/products"
        linkLabel={t("notFound.browseProducts")}
      />
    );

  const lang = i18n.language;
  const categoryLabel = productCategoryLabel(product, lang) || t("products.general");
  const name = productName(product, lang);
  const summary = productSummary(product, lang);
  const details = productDetails(product, lang);
  const displayPrice = priceRange(product.price, product.variants);

  return (
    <div className="bg-canvas min-h-screen py-20">
      {/* Breadcrumb */}
      <div className="border-b-divider border-b">
        <div className="container mx-auto px-4 py-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-sm text-gray-500"
          >
            <Link to="/" className="hover:text-primary transition-colors">
              {t("navbar.home")}
            </Link>
            <span>/</span>
            <Link to="/products" className="hover:text-primary transition-colors">
              {t("navbar.products")}
            </Link>
            {product.categorySlug && (
              <>
                <span>/</span>
                <Link
                  to={`/products?category=${product.categorySlug}`}
                  className="hover:text-primary transition-colors"
                >
                  {categoryLabel}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="line-clamp-1 font-semibold text-gray-800">
              {name}
            </span>
          </nav>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <button
          onClick={() => navigate(-1)}
          className="hover:text-primary mb-6 flex items-center gap-2 text-gray-600 transition-colors"
        >
          <ArrowLeftIcon className="size-5 rtl:rotate-180" />
          <span>{t("products.backToProducts")}</span>
        </button>

        <div className="mb-16 grid grid-cols-1 gap-12 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <ProductImageGallery images={product.images} productName={name} focusIndex={variant?.imageIndex ?? null} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="space-y-6"
          >
            {/* Category & actions */}
            <div className="flex items-center justify-between">
              <span className="bg-primary inline-block rounded-full px-3 py-1 text-sm font-semibold text-white">
                {categoryLabel}
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleToggleWishlist}
                  disabled={isToggling}
                  aria-pressed={isWishlisted}
                  aria-label={t("wishlist.toggle")}
                  className="rounded-full p-2 transition-colors hover:bg-gray-100"
                >
                  {isWishlisted ? (
                    <HeartSolidIcon className="size-6 text-red-500" />
                  ) : (
                    <HeartIcon className="size-6 text-gray-400" />
                  )}
                </button>
                <button
                  onClick={handleShare}
                  aria-label={t("products.share")}
                  className="rounded-full p-2 transition-colors hover:bg-gray-100"
                >
                  <ShareIcon className="size-6 text-gray-400" />
                </button>
              </div>
            </div>

            <h1 className="text-foreground text-3xl leading-tight font-bold">
              {name}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1" aria-label={`${product.rating} / 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <StarIcon
                    key={i}
                    className={`size-5 ${
                      i < Math.round(product.rating)
                        ? "fill-current text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
                <span className="ms-2 text-sm font-medium text-gray-700">
                  {product.rating.toFixed(1)}
                </span>
              </div>
              <span className="text-sm text-gray-500">
                ({t("products.reviewsCount", { count: product.reviewCount })})
              </span>
            </div>

            <p className="text-4xl font-bold text-green-600">
              {formatPrice(variant?.price ?? displayPrice.min)}
              {!variant && displayPrice.max > displayPrice.min && (
                <span className="text-2xl"> – {formatPrice(displayPrice.max)}</span>
              )}
            </p>

            {summary && (
              <div className="border-line border-y py-5">
                <h2 className="mb-2 text-sm font-bold tracking-[0.15em] text-gray-800 uppercase rtl:tracking-normal">
                  {t("products.aboutThisItem")}
                </h2>
                <ProductDescription text={summary} className="text-foreground/85" />
                {details && (
                  <a
                    href="#product-description"
                    className="text-primary mt-3 inline-block text-sm font-semibold hover:underline"
                  >
                    {t("products.seeFullDescription")}
                  </a>
                )}
              </div>
            )}

            {product.hasVariants && product.stock > 0 && (
              <VariantPicker
                options={product.options}
                variants={product.variants}
                selection={selection}
                onChange={(next) => {
                  setSelection(next);
                  setSelectedQuantity(1);
                }}
                showErrors={showOptionErrors}
              />
            )}

            {variant && variant.stock <= 0 && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {t("products.combinationSoldOut")}
              </p>
            )}

            {product.stock > 0 && !(variant && variant.stock <= 0) ? (
              <>
                {/* Quantity */}
                <div className="space-y-3">
                  <h2 className="font-semibold text-gray-800">
                    {t("products.quantity")}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center rounded-lg border border-gray-300">
                      <button
                        onClick={() => setSelectedQuantity((q) => Math.max(1, q - 1))}
                        disabled={selectedQuantity <= 1}
                        className="p-2 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        -
                      </button>
                      <span className="px-4 py-2 font-semibold" aria-live="polite">
                        {selectedQuantity}
                      </span>
                      <button
                        onClick={() =>
                          setSelectedQuantity((q) => Math.min(Math.max(stock, 1), q + 1))
                        }
                        disabled={needsChoice || selectedQuantity >= stock}
                        className="p-2 transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                    {!needsChoice && (
                      <span className="text-sm font-medium text-green-600">
                        ✓ {t("products.inStockCount", { count: stock })}
                      </span>
                    )}
                  </div>
                </div>

                {cartItem && (
                  <p className="bg-gold/10 text-primary flex w-fit items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold">
                    <ShoppingCartIcon className="size-4" />
                    {t("products.inYourCart", { count: cartItem.quantity })}
                  </p>
                )}

                {/* Actions */}
                <div className="flex flex-col gap-4 pt-6 sm:flex-row">
                  <Button
                    onClick={() => addToCart()}
                    disabled={isBusy}
                    size="lg"
                    className="flex flex-1 items-center justify-center gap-2"
                  >
                    <ShoppingCartIcon className="size-5" />
                    <span>{isBusy ? t("products.adding") : t("products.addToCart")}</span>
                  </Button>
                  <Button
                    onClick={() => addToCart(() => navigate("/cart"))}
                    disabled={isBusy}
                    variant="secondary"
                    size="lg"
                    className="flex-1"
                  >
                    {t("products.buyNow")}
                  </Button>
                </div>
              </>
            ) : product.stock > 0 ? null : (
              <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
                <h2 className="mb-2 text-xl font-bold text-red-600">
                  {t("products.outOfStock")}
                </h2>
                <p className="mb-2 text-gray-700">{t("products.outOfStockMessage")}</p>
                <p className="text-sm text-gray-500">{t("products.outOfStockHint")}</p>
              </div>
            )}

            {/* Perks */}
            <div className="grid grid-cols-1 gap-4 border-t pt-6 sm:grid-cols-3">
              <div className="flex items-center gap-3 text-sm">
                <TruckIcon className="size-5 text-green-600" />
                <span className="text-gray-700">
                  {getPricing().freeShippingThreshold !== null
                    ? t("products.freeShippingOver", {
                        amount: formatPrice(getPricing().freeShippingThreshold),
                      })
                    : t("checkout.cashOnDelivery")}
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <ShieldCheckIcon className="size-5 text-blue-600" />
                <span className="text-gray-700">{t("products.securePayment")}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <ArrowsRightLeftIcon className="size-5 text-purple-600" />
                <span className="text-gray-700">{t("products.easyReturns")}</span>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Description */}
        <section
          id="product-description"
          className="mb-16 scroll-mt-28 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
        >
          <h2 className="mb-4 text-2xl font-bold text-gray-800">
            {t("products.productDescription")}
          </h2>
          {details || summary ? (
            <ProductDescription
              text={details || summary}
              className="text-foreground max-w-3xl text-[1.02rem]"
            />
          ) : (
            <p className="text-muted">{t("products.noDescription")}</p>
          )}
        </section>

        <RelatedProducts
          currentProductId={product.id}
          categorySlug={product.categorySlug}
          categoryName={categoryLabel}
        />
      </div>
    </div>
  );
}

export default Product;
