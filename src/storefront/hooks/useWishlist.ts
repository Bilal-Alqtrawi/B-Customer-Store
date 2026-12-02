import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getWishlist,
  toggleWishlist,
  removeFromWishlist,
} from "@/storefront/services/wishlist.service";
import { defaultQueryOptions } from "@/storefront/hooks/queryConfig";

export function useWishlist() {
  const queryClient = useQueryClient();

  const { isLoading, data = [], error } = useQuery({
    queryKey: ["wishlist"],
    queryFn: getWishlist,
    ...defaultQueryOptions,
  });

  const toggleMutation = useMutation({
    mutationFn: toggleWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: removeFromWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });

  return {
    isLoading,
    wishlist: data,
    error,
    toggleWishlist: toggleMutation.mutate,
    removeFromWishlist: removeMutation.mutate,
    isToggling: toggleMutation.isPending,
  };
}
