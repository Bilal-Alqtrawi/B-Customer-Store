"use client";

import { Link } from "@/storefront/lib/router";
import CartItem from "../features/cart/CartItem";
import { useCart } from "../features/cart/useCart";
import Spinner from "../ui/Spinner";
import OrderSummary from "../features/order/OrderSummry";
import { ShoppingBagIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";
import { AnimatePresence, motion as Motion } from "motion/react";
import { useTranslation } from "react-i18next";

function Cart() {
  const { data: cartItems, cart, isLoading } = useCart();
  const { t } = useTranslation();

  if (isLoading)
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );

  if (!cartItems || cartItems.length === 0) {
    return (
      <Motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-32 text-center"
      >
        <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gray-100">
          <ShoppingBagIcon className="h-16 w-16 text-gray-400" />
        </div>
        <h1 className="mt-6 text-3xl font-bold text-gray-800">
          {t("cart.empty")}
        </h1>
        <p className="mt-2 text-lg text-gray-500">
          {t("cart.emptyDescription")}
        </p>
        <Link
          to="/products"
          className="bg-primary mt-8 inline-flex items-center gap-2 rounded-full px-8 py-3 font-semibold text-white transition-transform hover:scale-105"
        >
          <ArrowLeftIcon className="h-5 w-5 rtl:rotate-180" />
          <span>{t("cart.startShopping")}</span>
        </Link>
      </Motion.div>
    );
  }

  const subtotal = cart?.total_price ?? 0;

  return (
    <div className="py-16 sm:py-24">
      <div className="container mx-auto px-4">
        <div className="mb-12">
          <Link
            to="/products"
            className="hover:text-primary mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gray-500"
          >
            <ArrowLeftIcon className="h-4 w-4 rtl:rotate-180" />
            {t("cart.continueShopping")}
          </Link>
          <h1 className="text-foreground text-4xl font-extrabold tracking-tight">
            {t("cart.cart")}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="bg-popover ring-line rounded-[1.75rem] px-6 py-2 ring-1">
              <AnimatePresence>
                {cartItems.map((item) => (
                  <CartItem key={item.id} item={item} />
                ))}
              </AnimatePresence>
            </div>
          </div>

          <div className="lg:col-span-1">
            <OrderSummary subtotal={subtotal} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cart;
