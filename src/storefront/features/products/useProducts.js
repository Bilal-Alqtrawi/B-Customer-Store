import { useQuery } from "@tanstack/react-query";
import { getProducts } from "@/storefront/services/products.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useProducts(filters = {}) {
  const category = filters.category ?? filters;
  const categorySlug =
    typeof category === "string" && category !== "all" ? category : undefined;

  const { isLoading, data, error, refetch } = useQuery({
    queryKey: [
      "products",
      categorySlug,
      filters.search,
      filters.sortBy,
      filters.minPrice,
      filters.maxPrice,
      filters.inStockOnly,
    ],
    queryFn: () =>
      getProducts({
        categorySlug,
        search: filters.search,
        sortBy: filters.sortBy,
        minPrice: filters.minPrice,
        maxPrice: filters.maxPrice,
        inStockOnly: filters.inStockOnly,
      }),
    ...defaultQueryOptions,
  });

  return { isLoading, data, error, refetch };
}
