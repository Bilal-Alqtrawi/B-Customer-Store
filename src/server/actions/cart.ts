"use server";

import { z } from "zod";
import { lineKey, readCart, writeCart, MAX_LINES, MAX_QTY, type CartLine } from "@/server/cart-cookie";
import { supabasePublic } from "@/server/supabase-server";
import { toProductView } from "@/storefront/lib/utils";
import { attachVariants } from "@/storefront/lib/attach-variants";
import type { Cart, CartItem, Product } from "@/storefront/types/commerce";

export type CartResult =
  | { ok: true; cart: Cart }
  | { ok: false; error: "outOfStock" | "notFound" | "invalid" | "chooseOptions"; cart: Cart };

const uuid = z.string().uuid();
const quantity = z.number().int().min(0).max(MAX_QTY);

// `*` so the `options` column (migration 013) is included when it exists.
const PRODUCT_SELECT = `*, categories(*)`;

/** "productId" or "productId:variantId" → parts, or null when malformed. */
function parseLineId(id: string): { productId: string; variantId: string | null } | null {
  const [p, v, extra] = id.split(":");
  if (extra !== undefined || !uuid.safeParse(p).success) return null;
  if (v !== undefined && !uuid.safeParse(v).success) return null;
  return { productId: p, variantId: v ?? null };
}

/** Builds the cart from the cookie with CURRENT prices/stock; drops lines that no longer exist. */
async function priceCart(lines: CartLine[]): Promise<Cart> {
  if (lines.length === 0) {
    return { id: null, total_items: 0, total_price: 0, currency: "ILS", cart_items: [] };
  }
  const { data } = await supabasePublic()
    .from("products")
    .select(PRODUCT_SELECT)
    .in("id", [...new Set(lines.map((l) => l.productId))])
    .eq("is_active", true);

  const rows = await attachVariants(supabasePublic(), (data ?? []) as unknown as Product[]);
  const byId = new Map(rows.map((p) => [p.id, p]));
  const items: CartItem[] = lines.flatMap((l) => {
    const p = byId.get(l.productId);
    if (!p) return [];
    const view = toProductView(p);
    // A product with sizes/colours needs a valid active variant; a plain one must not have one.
    const variant = l.variantId ? view.variants.find((v) => v.id === l.variantId) : undefined;
    if (view.hasVariants !== Boolean(variant)) return [];
    const price = variant?.price ?? Number(p.price);
    return [{
      id: lineKey(l),
      cart_id: "cookie",
      product_id: p.id,
      variant_id: variant?.id ?? null,
      variant_values: variant?.values ?? null,
      quantity: l.quantity,
      unit_price: price,
      subtotal: price * l.quantity,
      product: view,
    }];
  });

  return {
    id: items.length ? "cookie" : null,
    total_items: items.reduce((n, i) => n + i.quantity, 0),
    total_price: items.reduce((n, i) => n + i.subtotal, 0),
    currency: "ILS",
    cart_items: items,
  };
}

/** Stock for a product or one of its variants; "chooseOptions" when a variant is required. */
async function stockOf(productId: string, variantId: string | null): Promise<number | null | "chooseOptions"> {
  const db = supabasePublic();
  const { data: variants } = await db
    .from("product_variants")
    .select("id, stock")
    .eq("product_id", productId)
    .eq("is_active", true);
  const list = variants ?? []; // table missing (migration 013 not applied) = no variants

  if (variantId) {
    const v = list.find((x) => x.id === variantId);
    return v ? Number(v.stock) : null;
  }
  if (list.length > 0) return "chooseOptions";

  const { data } = await db.from("products").select("stock").eq("id", productId).eq("is_active", true).maybeSingle();
  return data ? Number(data.stock) : null;
}

export async function getCartAction(): Promise<Cart> {
  return priceCart(await readCart());
}

export async function addToCartAction(id: string, qty = 1, variantId: string | null = null): Promise<CartResult> {
  const lines = await readCart();
  if (
    !uuid.safeParse(id).success ||
    (variantId !== null && !uuid.safeParse(variantId).success) ||
    !quantity.safeParse(qty).success ||
    qty < 1
  ) {
    return { ok: false, error: "invalid", cart: await priceCart(lines) };
  }
  const stock = await stockOf(id, variantId);
  if (stock === "chooseOptions") return { ok: false, error: "chooseOptions", cart: await priceCart(lines) };
  if (stock === null) return { ok: false, error: "notFound", cart: await priceCart(lines) };

  const key = lineKey({ productId: id, variantId });
  const existing = lines.find((l) => lineKey(l) === key);
  const next = Math.min((existing?.quantity ?? 0) + qty, MAX_QTY);
  if (next > stock) return { ok: false, error: "outOfStock", cart: await priceCart(lines) };
  if (!existing && lines.length >= MAX_LINES) return { ok: false, error: "invalid", cart: await priceCart(lines) };

  const updated = existing
    ? lines.map((l) => (lineKey(l) === key ? { ...l, quantity: next } : l))
    : [...lines, { productId: id, variantId, quantity: next }];
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

/** `lineId` = cart item id ("productId" or "productId:variantId"). */
export async function setCartQuantityAction(lineId: string, qty: number): Promise<CartResult> {
  const lines = await readCart();
  const parts = parseLineId(lineId);
  if (!parts || !quantity.safeParse(qty).success) {
    return { ok: false, error: "invalid", cart: await priceCart(lines) };
  }
  if (qty === 0) return removeFromCartAction(lineId);

  const stock = await stockOf(parts.productId, parts.variantId);
  if (stock === null || stock === "chooseOptions") return { ok: false, error: "notFound", cart: await priceCart(lines) };
  if (qty > stock) return { ok: false, error: "outOfStock", cart: await priceCart(lines) };

  const updated = lines.map((l) => (lineKey(l) === lineId ? { ...l, quantity: qty } : l));
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

export async function removeFromCartAction(lineId: string): Promise<CartResult> {
  const updated = (await readCart()).filter((l) => lineKey(l) !== lineId);
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

export async function clearCartAction(): Promise<Cart> {
  await writeCart([]);
  return priceCart([]);
}
