import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Product } from "@/types/api";

export const getProduct = (id: number): Promise<ApiResponse<Product>> =>
  api.get(`/products/${id}`);

export const getProductQueryOptions = (id: number) =>
  queryOptions({
    queryKey: ["product", id],
    queryFn: () => getProduct(id),
    enabled: Boolean(id),
  });

export const useProduct = ({
  productId,
  queryConfig,
}: {
  productId: number;
  queryConfig?: QueryConfig<typeof getProductQueryOptions>;
}) =>
  useQuery({
    ...getProductQueryOptions(productId),
    ...queryConfig,
  });
