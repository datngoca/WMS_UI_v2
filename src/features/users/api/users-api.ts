import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Role, User } from "@/types/api";

export const createUserSchema = z.object({
  fullName: z.string().min(1, "Vui lòng nhập họ và tên"),
  username: z.string().min(3, "Tên đăng nhập tối thiểu 3 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự"),
  active: z.boolean().default(true),
  roleIds: z.array(z.number()).min(1, "Vui lòng chọn ít nhất 1 vai trò"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserSchema = z.object({
  fullName: z.string().min(1, "Vui lòng nhập họ và tên"),
  username: z.string().min(3, "Tên đăng nhập tối thiểu 3 ký tự"),
  email: z.string().email("Email không hợp lệ"),
  password: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || val.length >= 6,
      "Mật khẩu mới phải có ít nhất 6 ký tự",
    ),
  active: z.boolean().default(true),
  roleIds: z.array(z.number()).min(1, "Vui lòng chọn ít nhất 1 vai trò"),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

const mapRoleIdsToPayload = (roleIds: number[], allRoles: Role[]) =>
  roleIds
    .map((rid) => allRoles.find((r) => r.id === rid))
    .filter((r): r is Role => Boolean(r))
    .map((r) => ({ id: r.id, name: r.name }));

export const createUser = ({
  data,
  allRoles,
}: {
  data: CreateUserInput;
  allRoles: Role[];
}): Promise<ApiResponse<User>> =>
  api.post("/users", {
    fullName: data.fullName.trim(),
    username: data.username.trim(),
    email: data.email.trim(),
    password: data.password,
    active: data.active,
    roles: mapRoleIdsToPayload(data.roleIds, allRoles),
  });

export const useCreateUser = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createUser>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createUser,
  });
};

export const updateUser = ({
  userId,
  data,
  allRoles,
}: {
  userId: number;
  data: UpdateUserInput;
  allRoles: Role[];
}): Promise<ApiResponse<User>> =>
  api.put(`/users/${userId}`, {
    fullName: data.fullName.trim(),
    username: data.username.trim(),
    email: data.email.trim(),
    password: data.password?.trim() || null,
    active: data.active,
    roles: mapRoleIdsToPayload(data.roleIds, allRoles),
  });

export const useUpdateUser = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof updateUser>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: updateUser,
  });
};

export const deleteUser = ({
  userId,
}: {
  userId: number;
}): Promise<ApiResponse<void>> => api.delete(`/users/${userId}`);

export const useDeleteUser = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof deleteUser>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: deleteUser,
  });
};
