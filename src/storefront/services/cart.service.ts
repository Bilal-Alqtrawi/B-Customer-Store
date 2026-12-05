/**
 * Cart Service — the cart lives in an httpOnly cookie (product ids + quantities),
 * managed by Server Actions in `src/server/actions/cart.ts`. Prices come from the DB.
 */
import {
  addToCartAction,
  clearCartAction,
  getCartAction,
  removeFromCartAction,
  setCartQuantityAction,
  type CartResult,
} from "@/server/actions/cart";
import { AppError } from "@/storefront/lib/errors";
import { calculateCartSummary } from "@/storefront/lib/utils";
import type { Cart, CartSummary } from "@/storefront/types/commerce";

/** Throws with a translation key suffix as `code` (`cart.errors.<code>`). */
function unwrap(result: CartResult): Cart {
  if (!result.ok) throw new AppError(result.error, result.error);
  return result.cart;
}

export function getCart(): Promise<Cart> {
  return getCartAction();
}

/** `variantId` is required for products with sizes/colours. */
export async function addToCart(productId: string, quantity = 1, variantId: string | null = null): Promise<Cart> {
  return unwrap(await addToCartAction(productId, quantity, variantId));
}

/** Cart line id = product id, or "productId:variantId" (CartItem.id). */
export async function updateCartItemQuantity(productId: string, quantity: number): Promise<Cart> {
  return unwrap(await setCartQuantityAction(productId, quantity));
}

export async function removeFromCart(productId: string): Promise<Cart> {
  return unwrap(await removeFromCartAction(productId));
}

export function clearCart(): Promise<Cart> {
  return clearCartAction();
}

export async function getCartSummary(): Promise<CartSummary> {
  const cart = await getCart();
  return { ...calculateCartSummary(cart.total_price), itemCount: cart.total_items };
}

/** Backward-compatible wrappers for legacy hooks */
export function addCartItem(payload: { cartItem: { product_id: string; quantity?: number } }): Promise<Cart> {
  return addToCart(payload.cartItem.product_id, payload.cartItem.quantity ?? 1);
}

export function updateQuantity(productId: string, quantity: number): Promise<Cart> {
  return updateCartItemQuantity(productId, quantity);
}

export function deleteCartItem(payload: { item: { id: string } }): Promise<Cart> {
  return removeFromCart(payload.item.id);
}
