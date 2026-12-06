import "server-only";
import { unstable_cache } from "next/cache";
import { getCategories, getProducts } from "@/storefront/services/products.service";

/**
 * Store catalogue for the server-rendered products page, cached for 5 minutes (same as the
 * product pages' ISR). The page then arrives with its carousel, category chips and grid in the
 * HTML instead of fetching them after hydration (which pushed the page down while it loaded).
 * A failure is not cached: the page falls back to fetching in the browser.
 */
const cachedCatalog = unstable_cache(
  async () => {
    const [products, categories] = await Promise.all([getProducts({ sortBy: "newest" }), getCategories()]);
    return { products, categories };
  },
  ["store-catalog", "v1"],
  { revalidate: 300 },
);

export async function getCatalog() {
  try {
    return await cachedCatalog();
  } catch (e) {
    console.warn("[store] catalog prefetch failed:", (e as Error).message);
    return null;
  }
}
