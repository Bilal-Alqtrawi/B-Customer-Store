import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getOrders,
  getOrdersByEmail,
  setOrderStatus,
  setPaymentStatus,
  updateOrderNotes,
  deleteOrder,
} from "@/services/api/orders";
import type { Order } from "@/types/commerce";

export function useOrders() {
  return useQuery<Order[]>({
    queryKey: ["orders"],
    queryFn: getOrders,
    staleTime: 1000 * 30,
  });
}

export function useCustomerOrders(email: string | null) {
  return useQuery<Order[]>({
    queryKey: ["orders", "by-email", email],
    queryFn: () => getOrdersByEmail(email!),
    enabled: !!email,
  });
}

/** Every order mutation also changes dashboard numbers and stock. */
function useInvalidateOrders() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["orders"] });
    queryClient.invalidateQueries({ queryKey: ["admin"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };
}

export function useSetOrderStatus() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: setOrderStatus, onSettled: invalidate });
}

export function useSetPaymentStatus() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: setPaymentStatus, onSettled: invalidate });
}

export function useUpdateOrderNotes() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: updateOrderNotes, onSuccess: invalidate });
}

export function useDeleteOrder() {
  const invalidate = useInvalidateOrders();
  return useMutation({ mutationFn: deleteOrder, onSuccess: invalidate });
}
