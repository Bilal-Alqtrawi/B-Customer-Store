import { useQuery } from "@tanstack/react-query";
import { getCustomers } from "@/services/api/customers";
import type { GuestCustomer } from "@/types/commerce";

/** Guest customers grouped from orders (read-only: customers have no accounts). */
export function useCustomers() {
  return useQuery<GuestCustomer[]>({
    queryKey: ["customers"],
    queryFn: getCustomers,
    staleTime: 1000 * 30,
  });
}
