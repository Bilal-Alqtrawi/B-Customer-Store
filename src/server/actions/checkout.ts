"use server";

import { z } from "zod";
import { readCart, writeCart } from "@/server/cart-cookie";
import { readCustomer, withOrder, writeCustomer, type SavedAddress, type SavedContact } from "@/server/customer-cookie";
import { supabaseAdmin } from "@/server/supabase-server";
import { rateLimit } from "@/server/rate-limit";
import { scheduleOrderNotifications } from "@/server/order-notify";
import type { Order, Payment } from "@/storefront/types/commerce";

const text = (max: number) => z.string().trim().min(1).max(max);

const checkoutSchema = z.object({
  firstName: text(60),
  lastName: text(60),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z.string().trim().regex(/^\+?[0-9\s\-().]{7,20}$/),
  address: text(200),
  city: text(80),
  // Not asked in Palestine (no postal codes in daily use); kept optional for old clients/cookies.
  zipCode: z.string().trim().max(20).default(""),
  country: z.string().trim().max(60).default(""),
  notes: z.string().trim().max(1000).optional(),
  paymentMethod: z.enum(["credit_card", "paypal", "cash_on_delivery", "bank_transfer"]),
  /** Delivery zone (required by the server as soon as one zone is active). */
  zoneId: z.string().uuid().nullish(),
  /** Display-only result of the (mock) gateway. Never the card number or CVV. */
  paymentData: z
    .object({
      gateway: z.string().max(20).optional(),
      mode: z.string().max(20).optional(),
      wallet: z.string().max(40).optional(),
      cardholderName: z.string().max(100).optional(),
      maskedCard: z.string().regex(/^\*{4}-\*{4}-\*{4}-\d{4}$/).optional(),
      expiryDate: z.string().regex(/^\d{2}\/\d{2}$/).optional(),
    })
    .strict()
    .default({}),
  paymentReference: z.string().max(40).optional(),
  rememberMe: z.boolean().default(true),
  /** Store language at checkout; the confirmation email uses it. */
  locale: z.enum(["en", "ar"]).default("en"),
});

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutError = "invalid" | "cartEmpty" | "outOfStock" | "rateLimited" | "unavailable" | "failed";
export type CheckoutResult =
  | { ok: true; order: Order; payment: Payment | null }
  | { ok: false; error: CheckoutError; fields?: string[] };

export async function placeOrderAction(input: CheckoutInput): Promise<CheckoutResult> {
  if (!(await rateLimit("checkout", 8, 10 * 60_000))) return { ok: false, error: "rateLimited" };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "invalid", fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0])))] };
  }
  const d = parsed.data;

  const lines = await readCart();
  if (lines.length === 0) return { ok: false, error: "cartEmpty" };

  let db;
  try {
    db = supabaseAdmin();
  } catch (e) {
    console.error("[checkout]", (e as Error).message);
    return { ok: false, error: "unavailable" };
  }

  const shippingAddress = {
    first_name: d.firstName,
    last_name: d.lastName,
    email: d.email,
    phone: d.phone,
    address: d.address,
    city: d.city,
    zip_code: d.zipCode,
    country: d.country,
  };

  const { data: order, error } = await db.rpc("place_guest_order", {
    p_items: lines.map((l) => ({ product_id: l.productId, variant_id: l.variantId ?? null, quantity: l.quantity })),
    p_customer: { name: `${d.firstName} ${d.lastName}`, email: d.email, phone: d.phone },
    p_shipping_address: shippingAddress,
    p_payment_method: d.paymentMethod,
    p_payment_data: d.paymentData,
    p_notes: d.notes || null,
    p_zone_id: d.zoneId ?? null,
  });

  if (error || !order) {
    if (error?.code === "P0001") return { ok: false, error: "outOfStock" };
    console.error("[checkout] place_guest_order:", error?.code, error?.message);
    if (error?.code === "22023") {
      const msg = error.message ?? "";
      const fields = /zone/i.test(msg) ? ["zoneId"] : /payment method/i.test(msg) ? ["paymentMethod"] : undefined;
      return { ok: false, error: "invalid", fields };
    }
    return { ok: false, error: "failed" };
  }

  // Test-mode capture (the mock gateway's "webhook"). A failure leaves the payment pending.
  let payment: Payment | null = null;
  if (d.paymentMethod === "credit_card" || d.paymentMethod === "paypal") {
    const { data, error: payError } = await db.rpc("guest_confirm_mock_payment", {
      p_order_id: (order as Order).id,
      p_email: d.email,
      p_reference: d.paymentReference ?? null,
    });
    if (payError) console.error("[checkout] capture:", payError.code, payError.message);
    payment = (data as Payment) ?? null;
  }

  // From here on the order EXISTS. Nothing below may turn it into an error, or the
  // customer sees "failed", retries, and places a duplicate order.
  const orderId = (order as Order).id;
  try {
    const { error: localeError } = await db.from("orders").update({ locale: d.locale }).eq("id", orderId);
    if (localeError) throw localeError;
  } catch (e) {
    console.error("[checkout] save locale:", (e as Error).message); // migration 011 missing?
  }
  scheduleOrderNotifications(orderId); // emails after the response; never throws

  try {
    await writeCart([]);
  } catch (e) {
    console.error("[checkout] clear cart:", (e as Error).message);
  }

  try {
    const saved = withOrder(await readCustomer(), (order as Order).id, d.email);
    const contact: SavedContact = { name: `${d.firstName} ${d.lastName}`, email: d.email, phone: d.phone };
    const address: SavedAddress = {
      first_name: d.firstName,
      last_name: d.lastName,
      address: d.address,
      city: d.city,
      zip_code: d.zipCode,
      country: d.country,
    };
    await writeCustomer(
      d.rememberMe
        ? { ...saved, contact, address }
        : { v: 1, orders: saved.orders }, // keep only the order list
    );
  } catch (e) {
    // Usually COOKIE_SECRET missing/short: "My orders" on this device won't list it,
    // but the order is placed and can still be tracked by number + email.
    console.error("[checkout] remember customer:", (e as Error).message);
  }

  return { ok: true, order: order as Order, payment };
}
