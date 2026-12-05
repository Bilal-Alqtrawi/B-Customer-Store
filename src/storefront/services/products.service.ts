import { supabase } from "@/storefront/lib/supabase";
import { handleSupabaseError } from "@/storefront/lib/errors";
import { toProductView } from "@/storefront/lib/utils";
import { attachVariants } from "@/storefront/lib/attach-variants";
import type {
  Category,
  Product,
  ProductFilters,
  ProductView,
} from "@/storefront/types/commerce";

/* const PRODUCT_SELECT = `
  *,
  categories(id, name, slug)
`; */

const PRODUCT_SELECT = `
  *,
  categories (*)
`;

export async function getProducts(
  filters: ProductFilters = {},
): Promise<ProductView[]> {
  // `!inner` makes the category filter drop non-matching products instead of
  // returning them with `categories: null`.
  let query = supabase
    .from("products")
    .select(
      filters.categorySlug
        ? PRODUCT_SELECT.replace("categories (", "categories!inner (")
        : PRODUCT_SELECT,
    )
    .eq("is_active", true);

  if (filters.categorySlug) {
    query = query.eq("categories.slug", filters.categorySlug);
  }
  if (filters.search && filters.search.length >= 2) {
    query = query.or(
      `name.ilike.%${filters.search}%,name_ar.ilike.%${filters.search}%,description.ilike.%${filters.search}%,description_ar.ilike.%${filters.search}%`,
    );
  }
  if (filters.minPrice !== undefined) {
    query = query.gte("price", filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte("price", filters.maxPrice);
  }
  if (filters.inStockOnly) {
    query = query.gt("stock", 0);
  }

  switch (filters.sortBy) {
    case "price_asc":
      query = query.order("price", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price", { ascending: false });
      break;
    case "rating":
      query = query.order("rating", { ascending: false });
      break;
    case "name":
      query = query.order("name", { ascending: true });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) handleSupabaseError(error, "Failed to fetch products");

  return (await attachVariants(supabase, data as unknown as Product[])).map(toProductView);
}

export async function getProductById(id: string): Promise<ProductView> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (error) handleSupabaseError(error, "Product not found");
  return toProductView((await attachVariants(supabase, [data as Product]))[0]);
}

export async function getProductBySlug(slug: string): Promise<ProductView> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (error) handleSupabaseError(error, "Product not found");
  return toProductView((await attachVariants(supabase, [data as Product]))[0]);
}

export async function getFeaturedProducts(limit = 8): Promise<ProductView[]> {
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("rating", { ascending: false })
    .limit(limit);

  if (error) handleSupabaseError(error, "Failed to fetch featured products");
  return (await attachVariants(supabase, data as Product[])).map(toProductView);
}

export async function getRelatedProducts(
  categoryId: string | null | undefined,
  excludeId: string,
  limit = 4,
): Promise<ProductView[]> {
  if (!categoryId) return [];

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("category_id", categoryId)
    .neq("id", excludeId)
    .limit(limit);

  if (error) handleSupabaseError(error, "Failed to fetch related products");
  return (await attachVariants(supabase, data as Product[])).map(toProductView);
}

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("is_active", true)
    .order("name");

  if (error) handleSupabaseError(error, "Failed to fetch categories");
  return data ?? [];
}

export async function getCategoryBySlug(
  slug: string,
): Promise<Category | null> {
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) handleSupabaseError(error, "Failed to fetch category");
  return data;
}

export async function searchProducts(query: string): Promise<ProductView[]> {
  return getProducts({ search: query, sortBy: "name" });
}
