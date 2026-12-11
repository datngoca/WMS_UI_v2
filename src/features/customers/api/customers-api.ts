import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig, QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Customer, Order } from "@/types/api";

export const customerFormSchema = z.object({
  code: z.string().optional().nullable(),
  name: z.string().min(1, "Tên khách hàng không được để trống"),
  phone: z.string().optional().nullable(),
  email: z
    .string()
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      "Địa chỉ email không hợp lệ",
    ),
  address: z.string().optional().nullable(),
  note: z.string().optional().nullable(),
  active: z.boolean().default(true),
});

export type CustomerFormInput = z.infer<typeof customerFormSchema>;

export const getCustomers = ({
  page = 1,
  size = 10,
  keyword = "",
}: {
  page?: number;
  size?: number;
  keyword?: string;
} = {}): Promise<ApiResponse<Customer[]>> =>
  api.get(
    `/customers?page=${page}&size=${size}&keyword=${encodeURIComponent(keyword)}`,
  );

export const getCustomersQueryOptions = ({
  page = 1,
  size = 10,
  keyword = "",
}: {
  page?: number;
  size?: number;
  keyword?: string;
} = {}) =>
  queryOptions({
    queryKey: ["customers", { page, size, keyword }],
    queryFn: () => getCustomers({ page, size, keyword }),
  });

export const useCustomers = ({
  page = 1,
  size = 10,
  keyword = "",
  queryConfig,
}: {
  page?: number;
  size?: number;
  keyword?: string;
  queryConfig?: QueryConfig<typeof getCustomersQueryOptions>;
} = {}) =>
  useQuery({
    ...getCustomersQueryOptions({ page, size, keyword }),
    ...queryConfig,
  });

export const getCustomerOrders = (
  customerId: number,
): Promise<ApiResponse<Order[]>> =>
  api.get(`/customers/${customerId}/orders`);

export const useCustomerOrders = (customerId: number, enabled = true) =>
  useQuery({
    queryKey: ["customers", customerId, "orders"],
    queryFn: () => getCustomerOrders(customerId),
    enabled: Boolean(customerId) && enabled,
  });

export const createCustomer = ({
  data,
}: {
  data: CustomerFormInput;
}): Promise<ApiResponse<Customer>> =>
  api.post("/customers", {
    ...data,
    code: data.code?.trim() || null,
    phone: data.phone?.trim() || null,
    email: data.email?.trim() || null,
    address: data.address?.trim() || null,
    note: data.note?.trim() || null,
  });

export const useCreateCustomer = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createCustomer>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createCustomer,
  });
};

export const updateCustomer = ({
  customerId,
  data,
}: {
  customerId: number;
  data: CustomerFormInput;
}): Promise<ApiResponse<Customer>> =>
  api.put(`/customers/${customerId}`, {
    ...data,
    code: data.code?.trim() || null,
    phone: data.phone?.trim() || null,
    email: data.email?.trim() || null,
    address: data.address?.trim() || null,
    note: data.note?.trim() || null,
  });

export const useUpdateCustomer = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof updateCustomer>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: updateCustomer,
  });
};

export const deleteCustomer = ({
  customerId,
}: {
  customerId: number;
}): Promise<ApiResponse<void>> => api.delete(`/customers/${customerId}`);

export const useDeleteCustomer = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof deleteCustomer>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: deleteCustomer,
  });
};
