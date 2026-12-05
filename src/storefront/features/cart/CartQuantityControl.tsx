"use client";

import { MinusIcon, PlusIcon, ShoppingCartIcon, TrashIcon } from "@heroicons/react/24/outline";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { cn, productName } from "@/storefront/lib/utils";
import { Link } from "@/storefront/lib/router";
import { useAddItem } from "./useAddItem";
import { useCart } from "./useCart";
import { useRemoveItem } from "./useRemoveItem";
import { useUpdateQuantity } from "./useUpdateQunatity";
import { useCartAddedFeedback } from "./useCartAddedFeedback";

/** Same limit as `MAX_QTY` in `server/cart-cookie.ts` (server-only, so not imported). */
const MAX_QTY = 99;

type Mutate = (vars: unknown, opts?: { onSuccess?: () => void }) => void;

interface CartQuantityControlProps {
  product: {
    id: string;
    stock: number;
    name?: string;
    nameAr?: string | null;
    hasVariants?: boolean;
    variants?: { id: string; stock: number }[];
  };
  /** The chosen size/colour combination (products with options). */
  variantId?: string | null;
  /** dark = ink pill (cards, modal), light = ivory pill (on dark surfaces). */
  tone?: "dark" | "gold";
  size?: "sm" | "md" | "lg";
  /** Short "Add" label instead of "Add to cart". */
  compact?: boolean;
  className?: string;
}

const SIZES = {
  sm: { box: "h-10 text-xs", icon: "size-4", btn: "w-10" },
  md: { box: "h-12 text-sm", icon: "size-4.5", btn: "w-12" },
  lg: { box: "h-14 text-base", icon: "size-5", btn: "w-14" },
} as const;

/**
 * Amazon-style cart control: "Add to cart" until the product is in the cart,
 * then a − qty + stepper (− turns into a trash icon at 1 and removes the line).
 */
export default function CartQuantityControl({
  product,
  tone = "dark",
  size = "md",
  compact = false,
  variantId = null,
  className,
}: Readonly<CartQuantityControlProps>) {
  const { t, i18n } = useTranslation();
  const { data: cartItems = [] } = useCart();
  const { addProductInCart, isPending: isAdding } = useAddItem();
  const { updateItemQuantity, isUpdating } = useUpdateQuantity();
  const { removeItem, isPending: isRemoving } = useRemoveItem();
  const cartAdded = useCartAddedFeedback();

  const key = variantId ? `${product.id}:${variantId}` : product.id;
  const line = cartItems.find((item: { id: string }) => item.id === key) as
    | { id: string; quantity: number }
    | undefined;
  const busy = isAdding || isUpdating || isRemoving;
  const stock = variantId ? (product.variants?.find((v) => v.id === variantId)?.stock ?? 0) : product.stock;
  const outOfStock = stock <= 0;
  const max = Math.min(stock, MAX_QTY);
  const s = SIZES[size];

  const stop = (e: React.MouseEvent) => {
    // Cards open the quick-view modal on click: keep cart clicks local.
    e.stopPropagation();
    e.preventDefault();
  };

  // Sizes/colours are picked on the product page (cards and quick view link there).
  if (product.hasVariants && !variantId && !outOfStock) {
    return (
      <Link
        to={`/products/${product.id}`}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        className={cn(
          "ease-luxe flex items-center justify-center gap-2 rounded-full px-5 font-bold tracking-[0.12em] uppercase transition-all rtl:tracking-normal duration-500",
          tone === "dark" ? "bg-ink text-ivory hover:bg-gold hover:text-ink" : "bg-gold text-ink hover:bg-ivory",
          s.box,
          className,
        )}
      >
        {t("products.chooseOptions")}
      </Link>
    );
  }

  if (outOfStock && !line) {
    return (
      <div
        className={cn(
          "bg-line-soft text-muted flex items-center justify-center rounded-full px-5 font-bold tracking-[0.15em] uppercase rtl:tracking-normal",
          s.box,
          className,
        )}
      >
        {t("products.outOfStock")}
      </div>
    );
  }

  if (!line) {
    return (
      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          stop(e);
          (addProductInCart as Mutate)(
            { productId: product.id, quantity: 1, variantId },
            { onSuccess: () => cartAdded(productName(product, i18n.language)) },
          );
        }}
        className={cn(
          "ease-luxe flex items-center justify-center gap-2 rounded-full px-5 font-bold tracking-[0.12em] uppercase transition-all rtl:tracking-normal duration-500 disabled:opacity-70",
          tone === "dark"
            ? "bg-ink text-ivory hover:bg-gold hover:text-ink"
            : "bg-gold text-ink hover:bg-ivory",
          s.box,
          className,
        )}
      >
        <ShoppingCartIcon className={s.icon} />
        <span>
          {isAdding ? t("products.adding") : t(compact ? "products.add" : "products.addToCart")}
        </span>
      </button>
    );
  }

  const qty = line.quantity;
  const atMax = qty >= max;

  const setQty = (next: number) =>
    (updateItemQuantity as Mutate)({ cartItemId: line.id, quantity: next });

  return (
    <div
      role="group"
      data-cursor="none"
      aria-label={t("cart.inCartLabel", { name: productName(product, i18n.language) })}
      onClick={stop}
      className={cn(
        "border-gold bg-background flex items-center justify-between overflow-hidden rounded-full border-2 font-bold",
        s.box,
        className,
      )}
    >
      <button
        type="button"
        disabled={busy}
        onClick={(e) => {
          stop(e);
          if (qty <= 1) {
            (removeItem as Mutate)(line.id, {
              onSuccess: () => toast.success(t("cart.itemRemovedFromCart")),
            });
          } else setQty(qty - 1);
        }}
        aria-label={qty <= 1 ? t("cart.remove") : t("cart.decrease")}
        className={cn(
          "hover:bg-line-soft flex h-full items-center justify-center transition-colors disabled:opacity-50",
          qty <= 1 ? "text-red-600" : "text-foreground",
          s.btn,
        )}
      >
        {qty <= 1 ? <TrashIcon className={s.icon} /> : <MinusIcon className={s.icon} />}
      </button>

      <span
        aria-live="polite"
        className={cn("text-foreground flex flex-1 flex-col items-center leading-none", busy && "animate-pulse")}
      >
        <span>{qty}</span>
        {/* Always say it is in the cart, also on small cards (it replaced the "Add" button). */}
        <span className="text-primary mt-0.5 text-[0.55rem] font-semibold tracking-[0.15em] uppercase rtl:text-[0.65rem] rtl:tracking-normal">
          {t("cart.inCart")}
        </span>
      </span>

      <button
        type="button"
        disabled={busy || atMax}
        onClick={(e) => {
          stop(e);
          setQty(qty + 1);
        }}
        aria-label={t("cart.increase")}
        title={atMax ? t("cart.maxReached") : undefined}
        className={cn(
          "text-foreground hover:bg-line-soft flex h-full items-center justify-center transition-colors disabled:cursor-not-allowed disabled:opacity-40",
          s.btn,
        )}
      >
        <PlusIcon className={s.icon} />
      </button>
    </div>
  );
}
