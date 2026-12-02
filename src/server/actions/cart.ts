"use server";

import { z } from "zod";
import { readCart, writeCart, MAX_LINES, MAX_QTY, type CartLine } from "@/server/cart-cookie";
import { supabasePublic } from "@/server/supabase-server";
import { toProductView } from "@/storefront/lib/utils";
import type { Cart, CartItem, Product } from "@/storefront/types/commerce";

export type CartResult = { ok: true; cart: Cart } | { ok: false; error: "outOfStock" | "notFound" | "invalid"; cart: Cart };

const productId = z.string().uuid();
const quantity = z.number().int().min(0).max(MAX_QTY);

const PRODUCT_SELECT = `id, name, slug, price, image_urls, stock, reserved_stock, rating, review_count,
  is_featured, is_active, name_ar, description, description_ar, categories(*)`;

/** Builds the cart from the cookie with CURRENT prices/stock; drops products that no longer exist. */
async function priceCart(lines: CartLine[]): Promise<Cart> {
  if (lines.length === 0) {
    return { id: null, total_items: 0, total_price: 0, currency: "USD", cart_items: [] };
  }
  const { data } = await supabasePublic()
    .from("products")
    .select(PRODUCT_SELECT)
    .in("id", lines.map((l) => l.productId))
    .eq("is_active", true);

  const byId = new Map(((data ?? []) as unknown as Product[]).map((p) => [p.id, p]));
  const items: CartItem[] = lines.flatMap((l) => {
    const p = byId.get(l.productId);
    if (!p) return [];
    const price = Number(p.price);
    return [{
      id: p.id, // the product id identifies the cart line
      cart_id: "cookie",
      product_id: p.id,
      quantity: l.quantity,
      unit_price: price,
      subtotal: price * l.quantity,
      product: toProductView(p),
    }];
  });

  return {
    id: items.length ? "cookie" : null,
    total_items: items.reduce((n, i) => n + i.quantity, 0),
    total_price: items.reduce((n, i) => n + i.subtotal, 0),
    currency: "USD",
    cart_items: items,
  };
}

async function stockOf(id: string): Promise<number | null> {
  const { data } = await supabasePublic()
    .from("products")
    .select("stock")
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();
  return data ? Number(data.stock) : null;
}

export async function getCartAction(): Promise<Cart> {
  return priceCart(await readCart());
}

export async function addToCartAction(id: string, qty = 1): Promise<CartResult> {
  const lines = await readCart();
  if (!productId.safeParse(id).success || !quantity.safeParse(qty).success || qty < 1) {
    return { ok: false, error: "invalid", cart: await priceCart(lines) };
  }
  const stock = await stockOf(id);
  if (stock === null) return { ok: false, error: "notFound", cart: await priceCart(lines) };

  const existing = lines.find((l) => l.productId === id);
  const next = Math.min((existing?.quantity ?? 0) + qty, MAX_QTY);
  if (next > stock) return { ok: false, error: "outOfStock", cart: await priceCart(lines) };
  if (!existing && lines.length >= MAX_LINES) return { ok: false, error: "invalid", cart: await priceCart(lines) };

  const updated = existing
    ? lines.map((l) => (l.productId === id ? { ...l, quantity: next } : l))
    : [...lines, { productId: id, quantity: next }];
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

export async function setCartQuantityAction(id: string, qty: number): Promise<CartResult> {
  const lines = await readCart();
  if (!productId.safeParse(id).success || !quantity.safeParse(qty).success) {
    return { ok: false, error: "invalid", cart: await priceCart(lines) };
  }
  if (qty === 0) return removeFromCartAction(id);

  const stock = await stockOf(id);
  if (stock === null) return { ok: false, error: "notFound", cart: await priceCart(lines) };
  if (qty > stock) return { ok: false, error: "outOfStock", cart: await priceCart(lines) };

  const updated = lines.map((l) => (l.productId === id ? { ...l, quantity: qty } : l));
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

export async function removeFromCartAction(id: string): Promise<CartResult> {
  const updated = (await readCart()).filter((l) => l.productId !== id);
  await writeCart(updated);
  return { ok: true, cart: await priceCart(updated) };
}

export async function clearCartAction(): Promise<Cart> {
  await writeCart([]);
  return priceCart([]);
}
