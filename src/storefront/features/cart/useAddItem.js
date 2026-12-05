import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addToCart, addCartItem } from "@/storefront/services/cart.service";
import { useCartErrorToast } from "./useCartErrorToast";

export function useAddItem() {
  const queryClient = useQueryClient();
  const onError = useCartErrorToast();

  const { mutate: addProductInCart, isPending } = useMutation({
    mutationFn: (payload) =>
      payload?.productId
        ? addToCart(payload.productId, payload.quantity ?? 1, payload.variantId ?? null)
        : addCartItem(payload),
    // The action returns the re-priced cart: use it directly (no extra round trip).
    onSuccess: (cart) => queryClient.setQueryData(["cart"], cart),
    onError,
  });

  return { addProductInCart, isPending };
}
