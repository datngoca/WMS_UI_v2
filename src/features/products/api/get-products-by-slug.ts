import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Product } from "@/types/api";

export const getProductsBySlug = (
  slug: string,
): Promise<ApiResponse<Product[]>> => {
  return api.get(`/products/category/${encodeURIComponent(slug)}`);
};

export const getProductsBySlugQueryOptions = (slug: string) =>
  queryOptions({
    queryKey: ["products", "category", slug],
    queryFn: () => getProductsBySlug(slug),
    enabled: Boolean(slug),
  });

type UseProductsBySlugOptions = {
  slug: string;
  queryConfig?: QueryConfig<typeof getProductsBySlugQueryOptions>;
};

export const useProductsBySlug = ({
  slug,
  queryConfig,
}: UseProductsBySlugOptions) => {
  return useQuery({
    ...getProductsBySlugQueryOptions(slug),
    ...queryConfig,
  });
};
