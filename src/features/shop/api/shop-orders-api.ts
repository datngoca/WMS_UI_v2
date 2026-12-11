import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/features/auth/store/auth-store";
import { api } from "@/lib/api-client";
import type { ApiResponse, Order } from "@/types/api";

export const getMyOrders = (): Promise<ApiResponse<Order[]>> =>
  api.get("/orders/my");

export const useMyOrders = (enabled = true) => {
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  return useQuery({
    queryKey: ["orders", "my"],
    queryFn: () => getMyOrders(),
    enabled: Boolean(token || refreshToken) && enabled,
  });
};

export const trackOrderByCode = (
  orderCode: string,
): Promise<ApiResponse<Order>> =>
  api.get(`/orders/track/${encodeURIComponent(orderCode.trim().toUpperCase())}`);
