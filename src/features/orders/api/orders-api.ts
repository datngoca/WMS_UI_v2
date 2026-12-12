import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig, QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Order, OrderStatus } from "@/types/api";

export const orderStatusMeta: Record<
  OrderStatus,
  { label: string; variant: "success" | "warning" | "destructive" }
> = {
  CONFIRMED: { label: "Đã xác nhận & Xuất kho", variant: "success" },
  PENDING: { label: "Chờ xác nhận", variant: "warning" },
  CANCELLED: { label: "Đã hủy & Hoàn kho", variant: "destructive" },
};

export const orderItemInputSchema = z.object({
  productId: z.coerce.number().min(1, "Vui lòng chọn sản phẩm"),
  quantity: z.coerce
    .number()
    .int("Số lượng phải là số nguyên")
    .min(1, "Số lượng tối thiểu là 1"),
  unitPrice: z.coerce.number().min(0, "Đơn giá không được âm"),
});

export const createOrderSchema = z.object({
  customerId: z.coerce.number().optional().nullable(),
  customerName: z.string().optional().nullable(),
  customerPhone: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
  items: z
    .array(orderItemInputSchema)
    .min(1, "Đơn hàng phải có ít nhất 1 mặt hàng"),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const getOrders = ({
  page = 1,
  size = 10,
}: {
  page?: number;
  size?: number;
} = {}): Promise<ApiResponse<Order[]>> =>
  api.get(`/orders?page=${page}&size=${size}`);

export const getOrdersQueryOptions = ({
  page = 1,
  size = 10,
}: {
  page?: number;
  size?: number;
} = {}) =>
  queryOptions({
    queryKey: ["orders", { page, size }],
    queryFn: () => getOrders({ page, size }),
  });

export const useOrders = ({
  page = 1,
  size = 10,
  queryConfig,
}: {
  page?: number;
  size?: number;
  queryConfig?: QueryConfig<typeof getOrdersQueryOptions>;
} = {}) =>
  useQuery({
    ...getOrdersQueryOptions({ page, size }),
    ...queryConfig,
  });

export const createOrder = ({
  data,
}: {
  data: CreateOrderInput;
}): Promise<ApiResponse<Order>> =>
  api.post("/orders", {
    customerId: data.customerId ? Number(data.customerId) : null,
    customerName: data.customerName?.trim() || "Khách lẻ",
    customerPhone: data.customerPhone?.trim() || null,
    note: data.note?.trim() || null,
    items: data.items.map((i) => ({
      productId: Number(i.productId),
      quantity: Number(i.quantity),
      unitPrice: Number(i.unitPrice),
    })),
  });

export const useCreateOrder = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createOrder>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createOrder,
  });
};

export const createShopOrder = ({
  data,
}: {
  data: CreateOrderInput;
}): Promise<ApiResponse<Order>> =>
  api.post("/orders/shop", {
    customerId: data.customerId ? Number(data.customerId) : null,
    customerName: data.customerName?.trim() || "Khách lẻ",
    customerPhone: data.customerPhone?.trim() || null,
    note: data.note?.trim() || null,
    items: data.items.map((i) => ({
      productId: Number(i.productId),
      quantity: Number(i.quantity),
      unitPrice: Number(i.unitPrice),
    })),
  });

export const useCreateShopOrder = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createShopOrder>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createShopOrder,
  });
};

export const cancelOrder = ({
  orderId,
}: {
  orderId: number;
}): Promise<ApiResponse<Order>> => api.put(`/orders/${orderId}/cancel`);

export const useCancelOrder = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof cancelOrder>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["inventories"] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: cancelOrder,
  });
};
