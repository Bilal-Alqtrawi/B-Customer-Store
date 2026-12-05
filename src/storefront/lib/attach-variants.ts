import type { SupabaseClient } from "@supabase/supabase-js";
import type { VariantRow } from "./variants";

/**
 * Adds `product_variants` to product rows with ONE extra query. Kept separate from the
 * product select on purpose: if migration 013 is not applied yet (no table), products
 * still load, just without sizes/colours.
 */
export async function attachVariants<T extends { id: string; product_variants?: VariantRow[] | null }>(
  db: SupabaseClient,
  rows: T[],
  /** Admin: also the switched-off combinations. */
  opts: { includeInactive?: boolean } = {},
): Promise<T[]> {
  if (!rows.length) return rows;
  let query = db
    .from("product_variants")
    .select("id, product_id, option_values, price, stock, sku, is_active, image_index, sort_order")
    .in("product_id", rows.map((r) => r.id));
  if (!opts.includeInactive) query = query.eq("is_active", true);
  const { data, error } = await query.order("sort_order");
  if (error) return rows;
  const byProduct = new Map<string, VariantRow[]>();
  for (const v of (data ?? []) as (VariantRow & { product_id: string })[]) {
    byProduct.set(v.product_id, [...(byProduct.get(v.product_id) ?? []), v]);
  }
  return rows.map((r) => ({ ...r, product_variants: byProduct.get(r.id) ?? [] }));
}
