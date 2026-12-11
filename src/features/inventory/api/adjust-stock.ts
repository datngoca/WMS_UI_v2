import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse } from "@/types/api";

export const stockAdjustSchema = z.object({
  productId: z.coerce.number().min(1, "Vui lòng chọn sản phẩm"),
  quantity: z.coerce
    .number()
    .int("Số lượng phải là số nguyên")
    .min(1, "Số lượng phải lớn hơn hoặc bằng 1"),
  reason: z.string().optional().nullable(),
});

export type StockAdjustInput = z.infer<typeof stockAdjustSchema>;

export const addStock = (
  data: StockAdjustInput,
): Promise<ApiResponse<void>> => {
  return api.post("/inventory/add", {
    productId: Number(data.productId),
    quantity: Number(data.quantity),
    reason: data.reason?.trim() || "Nhập hàng bổ sung vào kho",
  });
};

export const removeStock = (
  data: StockAdjustInput,
): Promise<ApiResponse<void>> => {
  return api.post("/inventory/remove", {
    productId: Number(data.productId),
    quantity: Number(data.quantity),
    reason: data.reason?.trim() || "Xuất hàng khỏi kho",
  });
};

export const useAddStock = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof addStock>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: addStock,
  });
};

export const useRemoveStock = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof removeStock>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: removeStock,
  });
};
