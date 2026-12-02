import { useQuery } from "@tanstack/react-query";
import { getFeaturedProducts } from "@/storefront/services/products.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useFeaturedProducts(limit = 8) {
  const { isLoading, data, error } = useQuery({
    queryKey: ["products", "featured", limit],
    queryFn: () => getFeaturedProducts(limit),
    ...defaultQueryOptions,
  });

  return { isLoading, data, error };
}
