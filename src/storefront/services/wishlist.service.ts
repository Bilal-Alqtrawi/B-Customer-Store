/**
 * Wishlist Service — kept on this device (localStorage, product ids only).
 * No account needed; products are loaded fresh so prices/stock are current.
 */
import { supabase } from "@/storefront/lib/supabase";
import { attachVariants } from "@/storefront/lib/attach-variants";
import { toProductView } from "@/storefront/lib/utils";
import type { Product, WishlistItem } from "@/storefront/types/commerce";

const KEY = "bc_wishlist";
const MAX = 100;
const UUID = /^[0-9a-f-]{36}$/i;

function readIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const ids = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(ids) ? ids.filter((id) => typeof id === "string" && UUID.test(id)).slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function writeIds(ids: string[]): void {
  window.localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX)));
}

export async function getWishlist(): Promise<WishlistItem[]> {
  const ids = readIds();
  if (ids.length === 0) return [];

  const { data } = await supabase
    .from("products")
    .select("*, categories(*)")
    .in("id", ids)
    .eq("is_active", true);

  const rows = await attachVariants(supabase, (data ?? []) as unknown as Product[]);
  const byId = new Map(rows.map((p) => [p.id, p]));
  return ids.flatMap((id) => {
    const p = byId.get(id);
    return p
      ? [{ id, user_id: "", product_id: id, created_at: "", product: toProductView(p) }]
      : [];
  });
}

export async function addToWishlist(productId: string): Promise<void> {
  const ids = readIds();
  if (!ids.includes(productId)) writeIds([productId, ...ids]);
}

export async function removeFromWishlist(productId: string): Promise<void> {
  writeIds(readIds().filter((id) => id !== productId));
}

export async function isInWishlist(productId: string): Promise<boolean> {
  return readIds().includes(productId);
}

export async function toggleWishlist(productId: string): Promise<boolean> {
  if (readIds().includes(productId)) {
    await removeFromWishlist(productId);
    return false;
  }
  await addToWishlist(productId);
  return true;
}
