import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Product } from "@/types/api";
import type { ProductFormInput } from "./create-product";

export const updateProduct = ({
  productId,
  data,
}: {
  productId: number;
  data: ProductFormInput;
}): Promise<ApiResponse<Product>> => {
  return api.put(`/products/${productId}`, {
    ...data,
    sku: data.sku?.trim() || null,
    variantGroup: data.variantGroup?.trim() || null,
    variantLabel: data.variantLabel?.trim() || null,
    imageUrl: data.imageUrl?.trim() || null,
    description: data.description?.trim() || null,
  });
};

export const useUpdateProduct = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof updateProduct>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: updateProduct,
  });
};
