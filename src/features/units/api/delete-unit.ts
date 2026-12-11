import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse } from "@/types/api";

export const deleteUnit = ({
  unitId,
}: {
  unitId: number;
}): Promise<ApiResponse<void>> => {
  return api.delete(`/units/${unitId}`);
};

type UseDeleteUnitOptions = {
  mutationConfig?: MutationConfig<typeof deleteUnit>;
};

export const useDeleteUnit = ({
  mutationConfig,
}: UseDeleteUnitOptions = {}) => {
  const queryClient = useQueryClient();

  const { onSuccess, ...resConfig } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["units"] });
      onSuccess?.(...args);
    },
    ...resConfig,
    mutationFn: deleteUnit,
  });
};
