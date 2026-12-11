import { api } from "@/lib/api-client";
import type { ApiResponse } from "@/types/api";

export const generateProductSku = (
  name: string,
): Promise<ApiResponse<{ sku: string }>> =>
  api.get(`/products/generate-sku?name=${encodeURIComponent(name)}`);
