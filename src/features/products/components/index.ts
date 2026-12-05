import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  type GalleryImage,
  type ProductInput,
  type VariantsInput,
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
    mutationFn: ({ input, gallery, variants }: { input: ProductInput; gallery: GalleryImage[]; variants?: VariantsInput | null }) =>
      createProduct(input, gallery, variants),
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
      variants,
    }: {
      product: Product;
      input: ProductInput;
      gallery: GalleryImage[];
      variants?: VariantsInput | null;
    }) => updateProduct(product, input, gallery, variants),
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
