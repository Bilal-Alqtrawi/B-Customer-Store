import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateCartItemQuantity } from "@/storefront/services/cart.service";
import { useCartErrorToast } from "./useCartErrorToast";

export function useUpdateQuantity() {
  const queryClient = useQueryClient();
  const onError = useCartErrorToast();

  const { mutate: updateItemQuantity, isPending: isUpdating } = useMutation({
    // The cart line id is the product id.
    mutationFn: ({ productId, quantity, cartItemId }) =>
      updateCartItemQuantity(cartItemId ?? productId, quantity),
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError,
  });

  return { updateItemQuantity, isUpdating };
}
