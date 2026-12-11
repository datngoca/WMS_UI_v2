import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse } from "@/types/api";

export const deleteProduct = ({
  productId,
}: {
  productId: number;
}): Promise<ApiResponse<void>> => {
  return api.delete(`/products/${productId}`);
};

export const useDeleteProduct = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof deleteProduct>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: deleteProduct,
  });
};
