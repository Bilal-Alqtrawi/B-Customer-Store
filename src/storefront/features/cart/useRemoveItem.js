import { useMutation, useQueryClient } from "@tanstack/react-query";
import { removeFromCart } from "@/storefront/services/cart.service";
import { useCartErrorToast } from "./useCartErrorToast";

export function useRemoveItem() {
  const queryClient = useQueryClient();
  const onError = useCartErrorToast();

  const { mutate: removeItem, isPending } = useMutation({
    mutationFn: (payload) => removeFromCart(payload?.item?.id ?? payload?.product_id ?? payload),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError,
  });

  return { removeItem, isPending };
}
