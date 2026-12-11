import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import { type MutationConfig } from "@/lib/react-query";
import { type ApiResponse } from "@/types/api";

export const createCategoryInputSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên danh mục"),
  description: z.string().optional().nullable(),
  parentId: z.number().optional().nullable(),
});

export type CreateCategoryInput = z.infer<typeof createCategoryInputSchema>;

export const createCategory = ({
  data,
}: {
  data: CreateCategoryInput;
}): Promise<ApiResponse<void>> => api.post(`/categories`, data);

type UseCreateCategoryOptions = {
  mutationConfig?: MutationConfig<typeof createCategory>;
};

export const useCreateCategory = ({
  mutationConfig,
}: UseCreateCategoryOptions = {}) => {
  const queryClient = useQueryClient();

  const { onSuccess, ...restConfig } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: createCategory,
  });
};
