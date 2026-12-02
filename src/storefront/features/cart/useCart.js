import { useQuery } from "@tanstack/react-query";
import { getCart } from "@/storefront/services/cart.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useCart() {
  const { isLoading, error, data } = useQuery({
    queryKey: ["cart"],
    queryFn: getCart,
    ...defaultQueryOptions,
    enabled: true,
  });

  return {
    isLoading,
    error,
    data: data?.cart_items ?? [],
    cart: data,
    itemCount: data?.total_items ?? 0,
  };
}
