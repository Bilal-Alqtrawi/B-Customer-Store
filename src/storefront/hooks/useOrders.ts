import { useQuery } from "@tanstack/react-query";
import { getMyOrders } from "@/storefront/services/orders.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

/** Orders placed or tracked on this device (from the encrypted customer cookie). */
export function useOrders() {
  const { isLoading, data, error } = useQuery({
    queryKey: ["orders"],
    queryFn: getMyOrders,
    ...defaultQueryOptions,
  });

  return {
    isLoading,
    orders: data?.orders ?? [],
    total: data?.total ?? 0,
    error,
  };
}
