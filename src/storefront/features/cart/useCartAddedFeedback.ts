"use client";

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useNavigate } from "@/storefront/lib/router";

/** Fired after an item lands in the cart: the navbar shows itself and pulses the cart badge. */
export const CART_ADDED_EVENT = "bc:cart-added";

/**
 * Feedback after "Add to cart": a toast naming the product with a "View cart" button,
 * plus the navbar event (the navbar hides while scrolling down, so the count change
 * would otherwise be invisible).
 */
export function useCartAddedFeedback() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return useCallback(
    (productLabel?: string) => {
      window.dispatchEvent(new CustomEvent(CART_ADDED_EVENT));
      toast.success(t("cart.itemAddedToCart"), {
        id: "cart-added", // one toast at a time when clicking several products quickly
        description: productLabel,
        action: { label: t("cart.viewCart"), onClick: () => navigate("/cart") },
        duration: 4500,
      });
    },
    [t, navigate],
  );
}
