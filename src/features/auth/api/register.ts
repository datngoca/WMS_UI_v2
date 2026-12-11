import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, RegisterResponse } from "@/types/api";

export const registerInputSchema = z.object({
  fullName: z.string().min(1, "Vui lòng nhập họ và tên"),
  username: z
    .string()
    .min(3, "Tên đăng nhập tối thiểu 3 ký tự")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Tên đăng nhập chỉ gồm chữ, số và ký tự _ . -"),
  email: z.string().email("Địa chỉ email không hợp lệ"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export type RegisterInput = z.infer<typeof registerInputSchema>;

export const registerAccount = (
  data: RegisterInput,
): Promise<ApiResponse<RegisterResponse>> => {
  return api.post("/auth/register", data);
};

type UseRegisterOptions = {
  mutationConfig?: MutationConfig<typeof registerAccount>;
};

export const useRegister = ({ mutationConfig }: UseRegisterOptions = {}) => {
  return useMutation({
    ...mutationConfig,
    mutationFn: registerAccount,
  });
};
