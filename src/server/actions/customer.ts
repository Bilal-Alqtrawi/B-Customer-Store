"use server";

import { z } from "zod";
import { clearCustomer, readCustomer, withOrder, writeCustomer, type SavedAddress, type SavedContact } from "@/server/customer-cookie";
import { supabaseAdmin } from "@/server/supabase-server";
import { rateLimit } from "@/server/rate-limit";
import type { Order } from "@/storefront/types/commerce";

const ORDER_SELECT = `
  id, order_number, status, total_amount, shipping_amount, tax_amount, discount_amount, currency,
  shipping_address, notes, tracking_number, created_at, updated_at, shipped_at, delivered_at,
  customer_name, customer_email, customer_phone, delivery_zone_name,
  order_items ( id, order_id, product_id, variant_id, variant_label, quantity, unit_price, subtotal, product:products(id, name, name_ar, image_urls) ),
  payments ( id, order_id, amount, currency, method, status, transaction_id, payment_data, created_at, updated_at )
`;

export type SavedCustomer = { contact: SavedContact | null; address: SavedAddress | null };

/** Details remembered on this device (for checkout prefill). */
export async function getSavedCustomerAction(): Promise<SavedCustomer> {
  const c = await readCustomer();
  return { contact: c.contact ?? null, address: c.address ?? null };
}

/** "Forget me": removes contact, address and the order list from this device. */
export async function forgetCustomerAction(): Promise<void> {
  await clearCustomer();
}

/** Orders placed or tracked on this device (ids come from the encrypted cookie). */
export async function getMyOrdersAction(): Promise<Order[]> {
  const { orders } = await readCustomer();
  if (orders.length === 0) return [];
  try {
    const { data, error } = await supabaseAdmin()
      .from("orders")
      .select(ORDER_SELECT)
      .in("id", orders.map((o) => o.id))
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as unknown as Order[];
  } catch (e) {
    console.error("[orders] list:", (e as Error).message);
    return [];
  }
}

const trackSchema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^BC-\d{6,10}$/),
  email: z.string().trim().toLowerCase().email().max(254),
});

export type TrackResult = { ok: true; order: Order } | { ok: false; error: "invalid" | "notFound" | "rateLimited" };

/** Finds an order by number + email and remembers it on this device. */
export async function trackOrderAction(input: { orderNumber: string; email: string }): Promise<TrackResult> {
  if (!(await rateLimit("track", 10, 10 * 60_000))) return { ok: false, error: "rateLimited" };
  const parsed = trackSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };

  const { data } = await supabaseAdmin()
    .from("orders")
    .select(ORDER_SELECT)
    .eq("order_number", parsed.data.orderNumber)
    .eq("customer_email", parsed.data.email)
    .maybeSingle();
  if (!data) return { ok: false, error: "notFound" };

  const order = data as unknown as Order;
  // Remembering is a bonus: a cookie problem (e.g. COOKIE_SECRET unset) must not hide the order.
  try {
    await writeCustomer(withOrder(await readCustomer(), order.id, parsed.data.email));
  } catch (e) {
    console.error("[orders] track: could not remember order on this device:", (e as Error).message);
  }
  return { ok: true, order };
}

export type CancelResult = { ok: true } | { ok: false; error: "notFound" | "notPending" | "failed" };

/** Cancels a pending order that belongs to this device. */
export async function cancelMyOrderAction(orderId: string): Promise<CancelResult> {
  const { orders } = await readCustomer();
  const mine = orders.find((o) => o.id === orderId);
  if (!mine) return { ok: false, error: "notFound" };

  const { error } = await supabaseAdmin().rpc("guest_cancel_order", {
    p_order_id: orderId,
    p_email: mine.email,
  });
  if (!error) return { ok: true };
  if (error.code === "22023") return { ok: false, error: "notPending" };
  if (error.code === "P0002") return { ok: false, error: "notFound" };
  console.error("[orders] cancel:", error.code, error.message);
  return { ok: false, error: "failed" };
}
