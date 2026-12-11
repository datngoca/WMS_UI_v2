import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api } from "@/lib/api-client";
import type { MutationConfig } from "@/lib/react-query";
import type { ApiResponse, Product } from "@/types/api";

export const productUnitInputSchema = z.object({
  unitId: z.coerce.number().min(1, "Vui lòng chọn đơn vị tính"),
  exchangeValue: z.coerce
    .number()
    .positive("Hệ số quy đổi phải lớn hơn 0"),
  price: z.coerce.number().min(0, "Giá bán không được âm"),
  sku: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  isBaseUnit: z.boolean().default(false),
});

export const productSpecInputSchema = z.object({
  label: z.string().min(1, "Nhập tên thông số"),
  value: z.string().min(1, "Nhập giá trị"),
});

export const productFormSchema = z
  .object({
    name: z.string().min(1, "Tên sản phẩm không được để trống"),
    sku: z.string().optional().nullable(),
    variantGroup: z.string().optional().nullable(),
    variantLabel: z.string().optional().nullable(),
    categories: z
      .array(z.coerce.number())
      .min(1, "Vui lòng chọn ít nhất 1 danh mục sản phẩm"),
    description: z.string().optional().nullable(),
    imageUrl: z.string().optional().nullable(),
    productUnits: z
      .array(productUnitInputSchema)
      .min(1, "Cần khai báo ít nhất 1 đơn vị tính cho sản phẩm"),
    specs: z.array(productSpecInputSchema).optional().default([]),
  })
  .superRefine((val, ctx) => {
    const unitIds = val.productUnits.map((u) => Number(u.unitId));
    const uniqueIds = new Set(unitIds);
    if (uniqueIds.size !== unitIds.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["productUnits"],
        message: "Đơn vị tính trong cùng một sản phẩm không được trùng lặp",
      });
    }
    const baseCount = val.productUnits.filter((u) => u.isBaseUnit).length;
    if (baseCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["productUnits"],
        message: "Vui lòng đánh dấu 1 đơn vị tính cơ sở (Base Unit)",
      });
    }
  });

export type ProductFormInput = z.infer<typeof productFormSchema>;

export const createProduct = ({
  data,
}: {
  data: ProductFormInput;
}): Promise<ApiResponse<Product>> => {
  return api.post("/products", {
    ...data,
    sku: data.sku?.trim() || null,
    variantGroup: data.variantGroup?.trim() || null,
    variantLabel: data.variantLabel?.trim() || null,
    imageUrl: data.imageUrl?.trim() || null,
    description: data.description?.trim() || null,
  });
};

export const useCreateProduct = ({
  mutationConfig,
}: {
  mutationConfig?: MutationConfig<typeof createProduct>;
} = {}) => {
  const queryClient = useQueryClient();
  const { onSuccess, ...rest } = mutationConfig || {};

  return useMutation({
    onSuccess: (...args) => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      onSuccess?.(...args);
    },
    ...rest,
    mutationFn: createProduct,
  });
};
