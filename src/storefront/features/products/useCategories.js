import { useQuery } from "@tanstack/react-query";
import { getCategories } from "@/storefront/services/products.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useCategories() {
  const { isLoading, data = [], error } = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
    ...defaultQueryOptions,
  });

  return { isLoading, categories: data, error };
}
