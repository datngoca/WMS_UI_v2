import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Inventory } from "@/types/api";

export const getInventories = ({
  page = 1,
  size = 10,
}: {
  page?: number;
  size?: number;
} = {}): Promise<ApiResponse<Inventory[]>> =>
  api.get(`/inventory?page=${page}&size=${size}`);

export const getInventoriesQueryOptions = ({
  page = 1,
  size = 10,
}: {
  page?: number;
  size?: number;
} = {}) =>
  queryOptions({
    queryKey: ["inventories", { page, size }],
    queryFn: () => getInventories({ page, size }),
  });

export const useInventories = ({
  page = 1,
  size = 10,
  queryConfig,
}: {
  page?: number;
  size?: number;
  queryConfig?: QueryConfig<typeof getInventoriesQueryOptions>;
} = {}) =>
  useQuery({
    ...getInventoriesQueryOptions({ page, size }),
    ...queryConfig,
  });
