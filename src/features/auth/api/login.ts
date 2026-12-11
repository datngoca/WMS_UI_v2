import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig, QueryConfig } from "@/lib/react-query";
import type { ApiResponse, LoginResponse, User } from "@/types/api";
import { useAuthStore } from "../store/auth-store";

export const loginInputSchema = z.object({
  username: z.string().min(1, "Vui lòng nhập tên đăng nhập"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
});

export type LoginInput = z.infer<typeof loginInputSchema>;

export const loginWithUsernameAndPassword = (
  data: LoginInput,
): Promise<ApiResponse<LoginResponse>> => {
  return api.post("/auth/login", data);
};

export const logoutFromServer = (
  refreshToken: string | null,
): Promise<ApiResponse<void>> => {
  return api.post("/auth/logout", refreshToken ? { refreshToken } : {});
};

export const getCurrentUser = (): Promise<ApiResponse<User>> => {
  return api.get("/auth/me");
};

export const getCurrentUserQueryOptions = () =>
  queryOptions({
    queryKey: ["auth", "me"],
    queryFn: () => getCurrentUser(),
  });

export const useCurrentUser = ({
  queryConfig,
}: {
  queryConfig?: QueryConfig<typeof getCurrentUserQueryOptions>;
} = {}) => {
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  return useQuery({
    ...getCurrentUserQueryOptions(),
    enabled: Boolean(token || refreshToken),
    ...queryConfig,
  });
};

type UseLoginOptions = {
  mutationConfig?: MutationConfig<typeof loginWithUsernameAndPassword>;
};

export const useLogin = ({ mutationConfig }: UseLoginOptions = {}) => {
  const setSession = useAuthStore((s) => s.setSession);
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (res, ...args) => {
      if (res.data?.jwt) {
        setSession({
          token: res.data.jwt,
          refreshToken: res.data.refreshToken ?? null,
          username: res.data.username,
        });
      }
      onSuccess?.(res, ...args);
    },
    ...rest,
    mutationFn: loginWithUsernameAndPassword,
  });
};
