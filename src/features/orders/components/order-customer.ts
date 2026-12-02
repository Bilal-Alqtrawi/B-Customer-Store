import type { Order } from "@/types/commerce";

/** Best-known customer identity: guest contact (migration 007), then old profile, then the address. */
export function orderCustomer(order: Order): {
  name: string | null;
  email: string | null;
  phone: string | null;
} {
  const a = order.shipping_address ?? {};
  const fromAddress = [a.first_name, a.last_name].filter(Boolean).join(" ").trim();
  return {
    name: order.customer_name || order.user?.full_name || fromAddress || null,
    email: order.customer_email || order.user?.email || a.email || null,
    phone: order.customer_phone || order.user?.phone_number || a.phone || null,
  };
}

/** What staff and customers both see, e.g. "BC-100001" (falls back to a short id for old rows). */
export function orderLabel(order: Pick<Order, "id"> & { order_number?: string | null }): string {
  return order.order_number || `#${order.id.slice(0, 8).toUpperCase()}`;
}
