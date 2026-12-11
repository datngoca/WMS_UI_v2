import { queryOptions, useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api-client";
import type { QueryConfig } from "@/lib/react-query";
import type { ApiResponse, Product } from "@/types/api";

export const getProductVariants = (
  variantGroup: string,
): Promise<ApiResponse<Product[]>> =>
  api.get(`/products/variants/${encodeURIComponent(variantGroup)}`);

export const getProductVariantsQueryOptions = (variantGroup?: string | null) =>
  queryOptions({
    queryKey: ["products", "variants", variantGroup],
    queryFn: () => getProductVariants(variantGroup!),
    enabled: Boolean(variantGroup?.trim()),
  });

export const useProductVariants = ({
  variantGroup,
  queryConfig,
}: {
  variantGroup?: string | null;
  queryConfig?: QueryConfig<typeof getProductVariantsQueryOptions>;
}) =>
  useQuery({
    ...getProductVariantsQueryOptions(variantGroup),
    ...queryConfig,
  });
