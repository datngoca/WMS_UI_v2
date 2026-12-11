import { useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  ImageIcon,
  Pen,
  Plus,
  ScanBarcode,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { type FieldError } from "react-hook-form";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormDrawer,
  Input,
  Textarea,
  TreeSelect,
} from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import type { TreeNodeData } from "@/components/ui/tree-select";
import { useCategories } from "@/features/categories/api/get-categories";
import { PosScannerModal } from "@/features/pos/components/pos-scanner-modal";
import { useUnits } from "@/features/units/api/get-units";
import type { Category, Product } from "@/types/api";

import {
  type ProductFormInput,
  productFormSchema,
  useCreateProduct,
} from "../api/create-product";
import { generateProductSku } from "../api/generate-sku";
import { lookupProductFromScanner } from "../api/lookup-product-scanner";
import { useUpdateProduct } from "../api/update-product";

const mapCategoriesToTree = (items: Category[] = []): TreeNodeData[] =>
  items.map((c) => ({
    name: c.name,
    value: String(c.id),
    children: c.children?.length ? mapCategoriesToTree(c.children) : undefined,
  }));

type ProductFormFieldsProps = {
  formId: string;
  initialProduct?: Product;
  onSubmit: (values: ProductFormInput) => void;
};

const ProductFormFields = ({
  formId,
  initialProduct,
  onSubmit,
}: ProductFormFieldsProps) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const [isGeneratingSku, setIsGeneratingSku] = React.useState(false);
  const [scannerOpen, setScannerOpen] = React.useState(false);
  const [lookupCode, setLookupCode] = React.useState("");
  const [isLookingUp, setIsLookingUp] = React.useState(false);
  const categoriesQuery = useCategories({});
  const unitsQuery = useUnits({ page: 1, size: 100 });

  const treeData = React.useMemo(
    () => mapCategoriesToTree(categoriesQuery.data?.data ?? []),
    [categoriesQuery.data],
  );
  const allUnits = React.useMemo(
    () => unitsQuery.data?.data ?? [],
    [unitsQuery.data],
  );

  const defaultValues: ProductFormInput = React.useMemo(() => {
    if (!initialProduct) {
      return {
        name: "",
        sku: "",
        categories: [],
        description: "",
        imageUrl: "",
        productUnits: [
          {
            unitId: allUnits[0]?.id ?? 0,
            exchangeValue: 1,
            price: 0,
            sku: "",
            barcode: "",
            imageUrl: "",
            isBaseUnit: true,
          },
        ],
        specs: [],
      };
    }

    return {
      name: initialProduct.name ?? "",
      sku: initialProduct.sku ?? "",
      categories: initialProduct.categories?.map((c) => c.id) ?? [],
      description: initialProduct.description ?? "",
      imageUrl: initialProduct.imageUrl ?? "",
      productUnits:
        initialProduct.productUnits && initialProduct.productUnits.length > 0
          ? initialProduct.productUnits.map((pu) => ({
              unitId: pu.unit?.id ?? 0,
              exchangeValue: pu.exchangeValue ?? 1,
              price: pu.price ?? 0,
              sku: pu.sku ?? "",
              barcode: pu.barcode ?? "",
              imageUrl: pu.imageUrl ?? "",
              isBaseUnit: Boolean(pu.isBaseUnit),
            }))
          : [
              {
                unitId: allUnits[0]?.id ?? 0,
                exchangeValue: 1,
                price: 0,
                sku: "",
                barcode: "",
                imageUrl: "",
                isBaseUnit: true,
              },
            ],
      specs: initialProduct.specs ?? [],
    };
  }, [initialProduct, allUnits]);

  return (
    <Form
      id={formId}
      onSubmit={onSubmit}
      schema={productFormSchema}
      options={{ defaultValues }}
      className="space-y-6"
    >
      {({ register, formState, watch, setValue }) => {
        const watchedName = watch("name");
        const watchedImageUrl = watch("imageUrl");
        const watchedCategories = watch("categories") ?? [];
        const watchedUnits = watch("productUnits") ?? [];
        const watchedSpecs = watch("specs") ?? [];

        const handleGenerateSku = async () => {
          setIsGeneratingSku(true);
          try {
            const res = await generateProductSku(watchedName || "SAN-PHAM");
            if (res.data?.sku) {
              setValue("sku", res.data.sku, { shouldDirty: true });
            }
          } finally {
            setIsGeneratingSku(false);
          }
        };

        const handleScannerLookup = async (rawCode: string) => {
          const trimmed = rawCode.trim();
          if (!trimmed) return;

          setIsLookingUp(true);
          try {
            const res = await lookupProductFromScanner(trimmed);
            const extracted = res.extractedSku || trimmed;

            if (res.status === "SUCCESS" && res.product) {
              const p = res.product;
              // Đồng bộ lại danh mục & đơn vị mới vừa được service tự tạo trong DB
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["categories"] }),
                queryClient.invalidateQueries({ queryKey: ["units"] }),
              ]);

              if (p.name) {
                setValue("name", p.name, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              if (p.sku || extracted) {
                setValue("sku", p.sku || extracted, { shouldDirty: true });
              }
              if (p.description) {
                setValue("description", p.description, { shouldDirty: true });
              }
              if (p.imageUrl) {
                setValue("imageUrl", p.imageUrl, { shouldDirty: true });
              }
              if (p.categories && p.categories.length > 0) {
                setValue("categories", p.categories, {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              }
              if (p.productUnits && p.productUnits.length > 0) {
                setValue(
                  "productUnits",
                  p.productUnits.map((u, idx) => ({
                    unitId: u.unitId || allUnits[0]?.id || 1,
                    exchangeValue: Number(u.exchangeValue) || 1,
                    price: Number(u.price) || 0,
                    sku: u.sku || "",
                    barcode: u.barcode || (idx === 0 ? extracted : ""),
                    imageUrl: u.imageUrl || "",
                    isBaseUnit: idx === 0 ? true : Boolean(u.isBaseUnit),
                  })),
                  { shouldDirty: true, shouldValidate: true },
                );
              }
              if (p.specs && p.specs.length > 0) {
                setValue("specs", p.specs, { shouldDirty: true });
              }

              addNotification({
                type: "success",
                title: "Đã tự động điền từ mã quét",
                message: `Tìm thấy sản phẩm "${p.name}" (${p.productUnits?.length ?? 0} quy cách đóng gói).`,
              });
            } else {
              // Không tìm thấy trên Lotte Mart -> điền sẵn mã vạch vào đơn vị cơ sở
              const nextUnits = watchedUnits.map((u, idx) =>
                idx === 0 ? { ...u, barcode: extracted } : u,
              );
              setValue("productUnits", nextUnits, { shouldDirty: true });
              if (!watch("sku")) {
                setValue("sku", extracted, { shouldDirty: true });
              }
              addNotification({
                type: "info",
                title: "Đã điền mã vạch vào sản phẩm",
                message:
                  res.message ||
                  `Chưa có dữ liệu tự động cho mã "${extracted}", bạn có thể nhập thông tin thủ công.`,
              });
            }
          } catch (err) {
            const msg =
              err instanceof Error
                ? err.message
                : "Không kết nối được tới dịch vụ quét mã (cổng 8000).";
            addNotification({
              type: "error",
              title: "Lỗi tra cứu mã quét",
              message: msg,
            });
          } finally {
            setIsLookingUp(false);
          }
        };

        const addUnitRow = () => {
          setValue(
            "productUnits",
            [
              ...watchedUnits,
              {
                unitId: 0,
                exchangeValue: 1,
                price: 0,
                sku: "",
                barcode: "",
                imageUrl: "",
                isBaseUnit: watchedUnits.length === 0,
              },
            ],
            { shouldDirty: true },
          );
        };

        const removeUnitRow = (idx: number) => {
          const next = watchedUnits.filter((_, i) => i !== idx);
          if (next.length > 0 && !next.some((u) => u.isBaseUnit)) {
            next[0].isBaseUnit = true;
          }
          setValue("productUnits", next, { shouldValidate: true });
        };

        const markAsBaseUnit = (idx: number) => {
          const next = watchedUnits.map((u, i) => ({
            ...u,
            isBaseUnit: i === idx,
            exchangeValue: i === idx ? 1 : u.exchangeValue,
          }));
          setValue("productUnits", next, { shouldValidate: true });
        };

        const addSpecRow = () => {
          setValue("specs", [...watchedSpecs, { label: "", value: "" }]);
        };

        const removeSpecRow = (idx: number) => {
          setValue(
            "specs",
            watchedSpecs.filter((_, i) => i !== idx),
          );
        };

        const unitsRootError = (
          formState.errors.productUnits as unknown as {
            message?: string;
            root?: { message?: string };
          }
        )?.message ||
          (
            formState.errors.productUnits as unknown as {
              root?: { message?: string };
            }
          )?.root?.message;

        return (
          <>
            {/* Khối Quét QR / Barcode tự động điền thông tin (WMS_SCANNER_QR) */}
            {!initialProduct && (
              <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ScanBarcode className="size-4 text-primary shrink-0" />
                    <span className="font-display text-xs font-bold text-foreground">
                      Quét QR / Mã vạch điền nhanh thông tin
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="default"
                    className="h-7 gap-1.5 px-2.5 text-xs"
                    onClick={() => setScannerOpen(true)}
                    icon={<Camera className="size-3.5" />}
                  >
                    Mở Camera quét
                  </Button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={lookupCode}
                    onChange={(e) => setLookupCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleScannerLookup(lookupCode);
                      }
                    }}
                    placeholder="Nhập hoặc quét mã vạch / QR để tự điền tên, giá, đơn vị..."
                    className="h-9 flex-1 rounded-lg border border-input bg-card px-3 font-mono text-xs text-foreground placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-9 shrink-0 px-3 text-xs"
                    isLoading={isLookingUp}
                    disabled={!lookupCode.trim()}
                    onClick={() => handleScannerLookup(lookupCode)}
                    icon={<Search className="size-3.5" />}
                  >
                    Tra cứu
                  </Button>
                </div>
              </div>
            )}

            <PosScannerModal
              isOpen={scannerOpen}
              onClose={() => setScannerOpen(false)}
              title="Quét mã sản phẩm (Barcode / QR)"
              description="Quét mã vạch sản phẩm để tự động điền tên, danh mục và quy cách đóng gói"
              onScanSuccess={(code) => {
                setLookupCode(code);
                setScannerOpen(false);
                handleScannerLookup(code);
              }}
            />

            {/* Khối 1: Thông tin cơ bản */}
            <div className="space-y-4">
              <h3 className="font-display text-sm font-bold text-foreground border-b border-border pb-2">
                1. Thông tin định danh sản phẩm
              </h3>

              <Input
                label="Tên sản phẩm *"
                placeholder="Ví dụ: Nước khoáng thiên nhiên LaVie 500ml"
                error={formState.errors["name"]}
                registration={register("name")}
              />

              <div className="grid gap-3 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-8">
                  <Input
                    label="Mã SKU sản phẩm"
                    info="Để trống hệ thống sẽ tự động sinh mã theo quy chuẩn SP-{TEN}-00001."
                    placeholder="Để trống để tự động sinh..."
                    error={formState.errors["sku"]}
                    registration={register("sku")}
                    className="font-mono uppercase"
                  />
                </div>
                <div className="sm:col-span-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full h-9"
                    isLoading={isGeneratingSku}
                    icon={<Sparkles className="size-3.5 text-primary" />}
                    onClick={handleGenerateSku}
                  >
                    Tự sinh mã SKU
                  </Button>
                </div>
              </div>

              <TreeSelect
                label="Danh mục ngành hàng *"
                placeholder="Chọn một hoặc nhiều danh mục..."
                data={treeData}
                multiple={true}
                loading={categoriesQuery.isLoading}
                value={watchedCategories.map(String)}
                onChange={(vals) => {
                  const arr = Array.isArray(vals)
                    ? vals.map(Number).filter((n) => !Number.isNaN(n))
                    : vals
                      ? [Number(vals)]
                      : [];
                  setValue("categories", arr, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }}
                error={
                  formState.errors["categories"] as unknown as
                    | FieldError
                    | undefined
                }
              />

              <div className="grid gap-3 sm:grid-cols-12 sm:items-start">
                <div className="sm:col-span-9">
                  <Input
                    label="Đường dẫn ảnh đại diện (URL)"
                    placeholder="https://example.com/product.jpg"
                    error={formState.errors["imageUrl"]}
                    registration={register("imageUrl")}
                  />
                </div>
                <div className="sm:col-span-3 pt-1 sm:pt-6">
                  <div className="flex h-12 w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                    {watchedImageUrl ? (
                      <img
                        src={watchedImageUrl}
                        alt="Xem trước sản phẩm"
                        className="h-full w-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display =
                            "none";
                        }}
                      />
                    ) : (
                      <ImageIcon className="size-5 text-muted-foreground" />
                    )}
                  </div>
                </div>
              </div>

              <Textarea
                label="Mô tả sản phẩm"
                placeholder="Ghi chú đặc điểm hàng hóa, điều kiện bảo quản trong kho..."
                error={formState.errors["description"]}
                registration={register("description")}
              />
            </div>

            {/* Khối 2: Đơn vị tính & Quy đổi */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    2. Đơn vị tính & Quy cách giá bán *
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Thiết lập đơn vị cơ sở (hệ số = 1) và các đơn vị đóng gói lớn hơn (Lốc, Thùng...)
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addUnitRow}
                  icon={<Plus className="size-3.5" />}
                >
                  Thêm ĐVT
                </Button>
              </div>

              {unitsRootError && (
                <p className="text-xs font-medium text-destructive">
                  {unitsRootError}
                </p>
              )}

              <div className="space-y-3">
                {watchedUnits.map((unitRow, idx) => {
                  const unitErrors = formState.errors.productUnits?.[idx];
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={unitRow.isBaseUnit ? "success" : "neutral"}
                          >
                            {unitRow.isBaseUnit
                              ? "Đơn vị cơ sở"
                              : `Quy cách #${idx + 1}`}
                          </Badge>
                          {!unitRow.isBaseUnit && (
                            <button
                              type="button"
                              onClick={() => markAsBaseUnit(idx)}
                              className="cursor-pointer text-xs font-medium text-primary hover:underline"
                            >
                              Đặt làm ĐVT cơ sở
                            </button>
                          )}
                        </div>
                        {watchedUnits.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="size-7 p-0 text-destructive hover:bg-destructive/10"
                            onClick={() => removeUnitRow(idx)}
                            aria-label="Xóa quy cách đơn vị"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-foreground">
                            Đơn vị tính *
                          </label>
                          <select
                            aria-label="Chọn đơn vị tính"
                            value={unitRow.unitId || ""}
                            onChange={(e) => {
                              const next = [...watchedUnits];
                              next[idx] = {
                                ...next[idx],
                                unitId: Number(e.target.value),
                              };
                              setValue("productUnits", next, {
                                shouldValidate: true,
                              });
                            }}
                            className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <option value="">-- Chọn ĐVT --</option>
                            {allUnits.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.name} ({u.code})
                              </option>
                            ))}
                          </select>
                          {unitErrors?.unitId?.message && (
                            <p className="text-xs text-destructive">
                              {unitErrors.unitId.message}
                            </p>
                          )}
                        </div>

                        <Input
                          type="number"
                          step="any"
                          label="Hệ số quy đổi *"
                          disabled={unitRow.isBaseUnit}
                          error={unitErrors?.exchangeValue}
                          registration={register(
                            `productUnits.${idx}.exchangeValue` as const,
                          )}
                          className="font-mono tabular-nums"
                        />

                        <Input
                          type="number"
                          step="100"
                          label="Giá bán (VND) *"
                          error={unitErrors?.price}
                          registration={register(
                            `productUnits.${idx}.price` as const,
                          )}
                          className="font-mono tabular-nums"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Mã vạch (Barcode)"
                          placeholder="893..."
                          error={unitErrors?.barcode}
                          registration={register(
                            `productUnits.${idx}.barcode` as const,
                          )}
                          className="font-mono"
                        />
                        <Input
                          label="SKU đơn vị (tùy chọn)"
                          placeholder="Tự sinh {SKU}-{CODE} nếu trống"
                          error={unitErrors?.sku}
                          registration={register(
                            `productUnits.${idx}.sku` as const,
                          )}
                          className="font-mono uppercase"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Khối 3: Thông số nổi bật */}
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-foreground">
                    3. Thông số kỹ thuật / Thuộc tính (Tùy chọn)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Thêm các thông tin như Xuất xứ, Trọng lượng, Hạn sử dụng...
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addSpecRow}
                  icon={<Plus className="size-3.5" />}
                >
                  Thêm thông số
                </Button>
              </div>

              {watchedSpecs.length > 0 && (
                <div className="space-y-2.5">
                  {watchedSpecs.map((_, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 sm:grid-cols-12 items-start"
                    >
                      <div className="sm:col-span-5">
                        <Input
                          placeholder="Tên thông số (VD: Xuất xứ)"
                          error={formState.errors.specs?.[idx]?.label}
                          registration={register(`specs.${idx}.label` as const)}
                        />
                      </div>
                      <div className="sm:col-span-6">
                        <Input
                          placeholder="Giá trị (VD: Việt Nam)"
                          error={formState.errors.specs?.[idx]?.value}
                          registration={register(`specs.${idx}.value` as const)}
                        />
                      </div>
                      <div className="sm:col-span-1 flex justify-end pt-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="size-8 p-0 text-destructive"
                          onClick={() => removeSpecRow(idx)}
                          aria-label="Xóa dòng thông số"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );
      }}
    </Form>
  );
};

export const CreateProduct = () => {
  const { addNotification } = useNotifications();
  const createMutation = useCreateProduct({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Tạo sản phẩm mới thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      size="lg"
      isDone={createMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Thêm sản phẩm
        </Button>
      }
      title="Thêm sản phẩm mới"
      description="Khai báo thông tin hàng hóa, mã SKU, danh mục và bảng giá theo đơn vị quy đổi."
      submitButton={
        <Button
          form="create-product-form"
          type="submit"
          size="sm"
          isLoading={createMutation.isPending}
        >
          Tạo sản phẩm
        </Button>
      }
    >
      <ProductFormFields
        formId="create-product-form"
        onSubmit={(values) => createMutation.mutate({ data: values })}
      />
    </FormDrawer>
  );
};

export const UpdateProduct = ({ product }: { product: Product }) => {
  const { addNotification } = useNotifications();
  const formId = `update-product-${product.id}`;

  const updateMutation = useUpdateProduct({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Cập nhật sản phẩm thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      size="lg"
      isDone={updateMutation.isSuccess}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Chỉnh sửa sản phẩm ${product.name}`}
          title="Chỉnh sửa"
        >
          <Pen className="size-3.5" />
        </Button>
      }
      title={`Chỉnh sửa: ${product.name}`}
      description={`Cập nhật thông tin và quy cách đơn vị cho mã ${product.sku}.`}
      submitButton={
        <Button
          form={formId}
          type="submit"
          size="sm"
          isLoading={updateMutation.isPending}
        >
          Lưu thay đổi
        </Button>
      }
    >
      <ProductFormFields
        formId={formId}
        initialProduct={product}
        onSubmit={(values) =>
          updateMutation.mutate({ productId: product.id, data: values })
        }
      />
    </FormDrawer>
  );
};
