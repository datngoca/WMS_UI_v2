import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Category } from "@/types/api";

export const updateCategoryInputSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên danh mục"),
  description: z.string().optional().nullable(),
  parentId: z.preprocess(
    (val) => {
      if (val === "" || val === null || val === undefined) return null;
      const num = Number(val);
      return Number.isNaN(num) ? null : num;
    },
    z.number().nullable().optional(),
  ),
});

export type UpdateCategoryInput = z.infer<typeof updateCategoryInputSchema>;

export const updateCategory = ({
  data,
  categoryId,
}: {
  data: UpdateCategoryInput;
  categoryId: number;
}): Promise<ApiResponse<Category>> => {
  return api.patch(`/categories/${categoryId}`, data);
};

type UseUpdateCategoryOptions = {
  mutationConfig?: MutationConfig<typeof updateCategory>;
};

export const useUpdateCategory = ({
  mutationConfig,
}: UseUpdateCategoryOptions = {}) => {
  const queryClient = useQueryClient();

  const { onSuccess, ...restConfig } = mutationConfig || {};

  return useMutation({
    onSuccess: (data, ...args) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["category"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(data, ...args);
    },
    ...restConfig,
    mutationFn: updateCategory,
  });
};
