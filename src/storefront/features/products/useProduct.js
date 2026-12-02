import { useQuery } from "@tanstack/react-query";
import { getProductById } from "@/storefront/services/products.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useProduct(productId) {
  const { isLoading, data, error } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => getProductById(productId),
    enabled: !!productId,
    ...defaultQueryOptions,
  });

  return { isLoading, data, error };
}
