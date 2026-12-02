import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  type GalleryImage,
  type ProductInput,
} from "@/services/api/products";
import type { Product } from "@/types/commerce";

export function useProducts() {
  return useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: getProducts,
    staleTime: 1000 * 30,
  });
}

function useInvalidateProducts() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ["products"] });
    queryClient.invalidateQueries({ queryKey: ["admin"] });
  };
}

export function useCreateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({ input, gallery }: { input: ProductInput; gallery: GalleryImage[] }) =>
      createProduct(input, gallery),
    onSuccess: invalidate,
  });
}

export function useUpdateProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: ({
      product,
      input,
      gallery,
    }: {
      product: Product;
      input: ProductInput;
      gallery: GalleryImage[];
    }) => updateProduct(product, input, gallery),
    onSuccess: invalidate,
  });
}

export function useDeleteProduct() {
  const invalidate = useInvalidateProducts();
  return useMutation({
    mutationFn: (product: Product) => deleteProduct(product),
    onSuccess: invalidate,
  });
}
