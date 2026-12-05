import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";

/**
 * Cart = product ids + quantities only (no personal data, no prices).
 * httpOnly and only changed by Server Actions. The server re-prices everything,
 * so editing this cookie by hand can't change what an order costs.
 */
export const CART_COOKIE = "bc_cart";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days
export const MAX_LINES = 50;
export const MAX_QTY = 99;

const linesSchema = z
  .array(
    z.object({
      p: z.string().uuid(),
      v: z.string().uuid().optional(),
      q: z.number().int().min(1).max(MAX_QTY),
    }),
  )
  .max(MAX_LINES);

/** variantId is set for products with sizes/colours (migration 013). */
export type CartLine = { productId: string; variantId?: string | null; quantity: number };

/** Line id used by the UI: the product id, or "productId:variantId". */
export const lineKey = (l: { productId: string; variantId?: string | null }) =>
  l.variantId ? `${l.productId}:${l.variantId}` : l.productId;

export async function readCart(): Promise<CartLine[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = linesSchema.safeParse(JSON.parse(raw));
    return parsed.success
      ? parsed.data.map((l) => ({ productId: l.p, variantId: l.v ?? null, quantity: l.q }))
      : [];
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]): Promise<void> {
  const store = await cookies();
  if (lines.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  const value = JSON.stringify(
    lines
      .slice(0, MAX_LINES)
      .map((l) => (l.variantId ? { p: l.productId, v: l.variantId, q: l.quantity } : { p: l.productId, q: l.quantity })),
  );
  store.set(CART_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}
