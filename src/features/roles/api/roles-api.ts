import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig, QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Role } from "@/types/api";

export const roleFormSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập mã vai trò (VD: ROLE_MANAGER)"),
  description: z.string().optional().nullable(),
});

export type RoleFormInput = z.infer<typeof roleFormSchema>;

export const getRoles = (): Promise<ApiResponse<Role[]>> => api.get("/roles");

export const getRolesQueryOptions = () =>
  queryOptions({
    queryKey: ["roles"],
    queryFn: () => getRoles(),
  });

export const useRoles = ({
  queryConfig,
}: {
  queryConfig?: QueryConfig<typeof getRolesQueryOptions>;
} = {}) =>
  useQuery({
    ...getRolesQueryOptions(),
    ...queryConfig,
  });

export const createRole = ({
  data,
}: {
  data: RoleFormInput;
}): Promise<ApiResponse<Role>> =>
  api.post("/roles", {
    name: data.name.trim().toUpperCase(),
    description: data.description?.trim() || null,
  });

export const useCreateRole = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createRole>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createRole,
  });
};

export const updateRole = ({
  roleId,
  data,
}: {
  roleId: number;
  data: RoleFormInput;
}): Promise<ApiResponse<Role>> =>
  api.put(`/roles/${roleId}`, {
    name: data.name.trim().toUpperCase(),
    description: data.description?.trim() || null,
  });

export const useUpdateRole = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof updateRole>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: updateRole,
  });
};

export const deleteRole = ({
  roleId,
}: {
  roleId: number;
}): Promise<ApiResponse<void>> => api.delete(`/roles/${roleId}`);

export const useDeleteRole = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof deleteRole>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["roles"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: deleteRole,
  });
};
