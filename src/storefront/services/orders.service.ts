/**
 * Orders Service — guest orders through Server Actions (`src/server/actions/*`).
 * The browser never talks to the orders tables directly.
 */
import { placeOrderAction, type CheckoutInput, type CheckoutResult } from "@/server/actions/checkout";
import {
  cancelMyOrderAction,
  getMyOrdersAction,
  trackOrderAction,
} from "@/server/actions/customer";
import { AppError } from "@/storefront/lib/errors";
import type { Order } from "@/storefront/types/commerce";

export type { CheckoutInput, CheckoutResult };

/** Places the order from the cart cookie. Returns the result; does not throw on business errors. */
export function placeOrder(input: CheckoutInput): Promise<CheckoutResult> {
  return placeOrderAction(input);
}

/** Orders placed or tracked on this device. */
export async function getMyOrders(): Promise<{ orders: Order[]; total: number }> {
  const orders = await getMyOrdersAction();
  return { orders, total: orders.length };
}

/** Find an order by number + email (also remembers it on this device). Throws `AppError(code)`. */
export async function trackOrder(orderNumber: string, email: string): Promise<Order> {
  const result = await trackOrderAction({ orderNumber, email });
  if (!result.ok) throw new AppError(result.error, result.error);
  return result.order;
}

/** Customer cancel: only pending orders from this device; stock is returned. */
export async function cancelOrder(orderId: string): Promise<void> {
  const result = await cancelMyOrderAction(orderId);
  if (!result.ok) throw new AppError(result.error, result.error);
}
