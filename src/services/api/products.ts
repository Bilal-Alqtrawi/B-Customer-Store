import { supabase } from "@/lib/supabase";
import type { Product } from "@/types/commerce";
import { handleSupabaseError } from "@/lib/api";
import { removeImages, uploadImage } from "./storage";
import { attachVariants } from "@/storefront/lib/attach-variants";
import type { ProductOption } from "@/storefront/lib/variants";

/** What the variants editor saves: options + one row per combination. */
export interface VariantsInput {
  options: ProductOption[];
  variants: {
    option_values: string[];
    price: number | null;
    stock: number;
    sku: string | null;
    is_active: boolean;
    image_index: number | null;
  }[];
}

/** One transaction in the DB (admin_save_product_variants, migration 013). */
async function saveVariants(productId: string, v: VariantsInput) {
  const { error } = await supabase.rpc("admin_save_product_variants", {
    p_product_id: productId,
    p_options: v.options,
    p_variants: v.variants,
  });
  if (error) handleSupabaseError(error, "Failed to save sizes/colours");
}

/** Must match the check in supabase/migrations/009_product_i18n_gallery.sql. */
export const PRODUCT_MAX_IMAGES = 4;

export interface ProductInput {
  name: string;
  name_ar: string | null;
  description: string;
  description_ar: string | null;
  long_description: string | null;
  long_description_ar: string | null;
  price: number;
  stock: number;
  sku: string | null;
  category_id: string | null;
  is_active: boolean;
  is_featured: boolean;
}

function toProduct(row: Record<string, unknown>): Product {
  return {
    ...(row as unknown as Product),
    price: Number(row.price),
    cost_price: row.cost_price == null ? undefined : Number(row.cost_price),
    image_urls: Array.isArray(row.image_urls)
      ? (row.image_urls as string[]).slice(0, PRODUCT_MAX_IMAGES)
      : [],
    description: (row.description as string) ?? "",
    sku: (row.sku as string) ?? "",
  };
}

/** Latin/Arabic-safe slug with a short random suffix so it stays unique. */
function makeSlug(name: string): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9؀-ۿ\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 60) || "product";
  return `${base}-${crypto.randomUUID().slice(0, 6)}`;
}

export async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) handleSupabaseError(error, "Failed to fetch products");
  const rows = await attachVariants(supabase, (data ?? []) as { id: string }[], { includeInactive: true });
  return rows.map(toProduct);
}

/** One gallery slot in the admin form: an image already saved, or a new file to upload. */
export type GalleryImage =
  | { kind: "url"; id: string; url: string }
  | { kind: "file"; id: string; file: File; preview: string };

/** Uploads the new files in parallel and returns the final URL list in gallery order. */
async function resolveGallery(gallery: GalleryImage[]) {
  const slots = gallery.slice(0, PRODUCT_MAX_IMAGES);
  const results = await Promise.allSettled(
    slots.map((g) => (g.kind === "url" ? Promise.resolve(g.url) : uploadImage("products", g.file))),
  );
  const uploaded = results.flatMap((r, i) =>
    r.status === "fulfilled" && slots[i].kind === "file" ? [r.value] : [],
  );
  const failed = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (failed) {
    await removeImages("products", uploaded);
    throw failed.reason instanceof Error ? failed.reason : new Error("Image upload failed");
  }
  return {
    urls: results.map((r) => (r as PromiseFulfilledResult<string>).value),
    uploaded,
  };
}

export async function createProduct(
  input: ProductInput,
  gallery: GalleryImage[],
  variants?: VariantsInput | null,
): Promise<Product> {
  const { urls, uploaded } = await resolveGallery(gallery);

  const { data, error } = await supabase
    .from("products")
    .insert({ ...input, slug: makeSlug(input.name), image_urls: urls })
    .select()
    .single();

  if (error) {
    await removeImages("products", uploaded);
    handleSupabaseError(error, "Failed to create product");
  }
  if (variants?.options.length) await saveVariants(data.id, variants);
  return toProduct(data);
}

/**
 * Updates fields and the gallery (order = gallery order, first = cover).
 * The slug is kept (stable store URLs). Stored images the admin removed are
 * deleted from storage only after the row is saved.
 */
export async function updateProduct(
  product: Product,
  input: ProductInput,
  gallery: GalleryImage[],
  variants?: VariantsInput | null,
): Promise<Product> {
  const { urls, uploaded } = await resolveGallery(gallery);

  const { data, error } = await supabase
    .from("products")
    .update({ ...input, image_urls: urls })
    .eq("id", product.id)
    .select()
    .single();

  if (error) {
    await removeImages("products", uploaded);
    handleSupabaseError(error, "Failed to update product");
  }

  // `null` = untouched. An empty option list removes every size/colour.
  if (variants) await saveVariants(product.id, variants);

  const dropped = (product.image_urls ?? []).filter((u) => !urls.includes(u));
  if (dropped.length) await removeImages("products", dropped);
  return toProduct(data);
}

/**
 * Deletes a product. Products that appear in orders cannot be deleted
 * (order_items ON DELETE RESTRICT), so they are archived instead.
 */
export async function deleteProduct(product: Product): Promise<"deleted" | "archived"> {
  const { error } = await supabase.from("products").delete().eq("id", product.id);

  if (error?.code === "23503") {
    const { error: archiveError } = await supabase
      .from("products")
      .update({ is_active: false })
      .eq("id", product.id);
    if (archiveError) handleSupabaseError(archiveError, "Failed to archive product");
    return "archived";
  }
  if (error) handleSupabaseError(error, "Failed to delete product");

  await removeImages("products", product.image_urls ?? []);
  return "deleted";
}
