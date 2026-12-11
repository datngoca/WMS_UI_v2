import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Unit } from "@/types/api";

export const createUnitInputSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên đơn vị tính"),
  code: z
    .string()
    .min(1, "Vui lòng nhập mã ký hiệu")
    .max(20, "Mã ký hiệu tối đa 20 ký tự"),
  description: z.string().optional().nullable(),
});

export type CreateUnitInput = z.infer<typeof createUnitInputSchema>;

export const createUnit = ({
  data,
}: {
  data: CreateUnitInput;
}): Promise<ApiResponse<Unit>> =>
  api.post(`/units`, {
    ...data,
    code: data.code.trim().toUpperCase(),
  });

type UseCreateUnitOptions = {
  mutationConfig?: MutationConfig<typeof createUnit>;
};

export const useCreateUnit = ({
  mutationConfig,
}: UseCreateUnitOptions = {}) => {
  const queryClient = useQueryClient();

  const { onSuccess, ...restConfig } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["units"] });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: createUnit,
  });
};
