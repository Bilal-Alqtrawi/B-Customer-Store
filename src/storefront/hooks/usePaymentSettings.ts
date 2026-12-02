import { useQuery } from "@tanstack/react-query";
import { getPaymentSettings } from "@/storefront/services/payments.service";

/** Whether the mock (test-mode) gateway is on. Admins switch it in Dashboard → Settings. */
export function usePaymentSettings() {
  const { data, isLoading } = useQuery({
    queryKey: ["app-settings", "payments"],
    queryFn: getPaymentSettings,
    staleTime: 60_000,
  });
  return { mockPaymentsEnabled: data?.mockPaymentsEnabled ?? false, isLoading };
}
