import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Unit } from "@/types/api";

export const updateUnitInputSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên đơn vị tính"),
  code: z
    .string()
    .min(1, "Vui lòng nhập mã ký hiệu")
    .max(20, "Mã ký hiệu tối đa 20 ký tự"),
  description: z.string().optional().nullable(),
});

export type UpdateUnitInput = z.infer<typeof updateUnitInputSchema>;

export const updateUnit = ({
  data,
  unitId,
}: {
  data: UpdateUnitInput;
  unitId: number;
}): Promise<ApiResponse<Unit>> =>
  api.put(`/units/${unitId}`, {
    ...data,
    code: data.code.trim().toUpperCase(),
  });

type UseUpdateUnitOptions = {
  mutationConfig?: MutationConfig<typeof updateUnit>;
};

export const useUpdateUnit = ({
  mutationConfig,
}: UseUpdateUnitOptions = {}) => {
  const queryClient = useQueryClient();

  const { onSuccess, ...restConfig } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["units"] });
      queryClient.invalidateQueries({ queryKey: ["unit"] });
      onSuccess?.(...args);
    },
    ...restConfig,
    mutationFn: updateUnit,
  });
};
