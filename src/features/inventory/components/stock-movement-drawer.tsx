import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpFromLine,
  Check,
  ChevronsUpDown,
  Minus,
  Package,
  Plus,
  Search,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Form, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useProducts } from "@/features/products/api/get-products";
import { useDisclosure } from "@/hooks/use-disclosure";
import { cn } from "@/utils/cn";
import { formatNumber } from "@/utils/format";

import {
  type StockAdjustInput,
  stockAdjustSchema,
  useAddStock,
  useRemoveStock,
} from "../api/adjust-stock";
import { useInventories } from "../api/get-inventories";

type StockMovementDrawerProps = {
  mode: "inbound" | "outbound";
  defaultProductId?: number;
  compact?: boolean;
};

const INBOUND_REASONS = [
  "Nhập lô hàng nhà cung cấp",
  "Nhập hoàn trả từ khách",
  "Bổ sung sau kiểm kê",
  "Nhập điều chuyển nội bộ",
];

const OUTBOUND_REASONS = [
  "Xuất chuyển kho nội bộ",
  "Xuất hủy hàng hỏng / hết hạn",
  "Xuất hàng mẫu kiểm định",
  "Điều chỉnh giảm sau kiểm kê",
];

export const StockMovementDrawer = ({
  mode,
  defaultProductId,
  compact = false,
}: StockMovementDrawerProps) => {
  const isInbound = mode === "inbound";
  const { isOpen, open, close } = useDisclosure();
  const { addNotification } = useNotifications();
  const [localError, setLocalError] = React.useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [productSearch, setProductSearch] = React.useState("");

  const productsQuery = useProducts({ page: 1, size: 100 });
  const inventoriesQuery = useInventories({ page: 1, size: 100 });

  const products = React.useMemo(
    () => productsQuery.data?.data ?? [],
    [productsQuery.data],
  );
  const inventories = React.useMemo(
    () => inventoriesQuery.data?.data ?? [],
    [inventoriesQuery.data],
  );

  const stockMap = React.useMemo(() => {
    const map = new Map<number, number>();
    for (const inv of inventories) {
      map.set(inv.productId, inv.quantity);
    }
    return map;
  }, [inventories]);

  const filteredProducts = React.useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.productUnits?.some((u) => u.barcode?.toLowerCase().includes(q)),
    );
  }, [products, productSearch]);

  const addMutation = useAddStock({
    mutationConfig: {
      onSuccess: (res) => {
        setLocalError(null);
        addNotification({
          type: "success",
          title: res.message || "Nhập kho thành công",
        });
        close();
      },
    },
  });

  const removeMutation = useRemoveStock({
    mutationConfig: {
      onSuccess: (res) => {
        setLocalError(null);
        addNotification({
          type: "success",
          title: res.message || "Xuất kho thành công",
        });
        close();
      },
    },
  });

  const activeMutation = isInbound ? addMutation : removeMutation;
  const formId = `${mode}-stock-${defaultProductId ?? "general"}`;
  const reasonPresets = isInbound ? INBOUND_REASONS : OUTBOUND_REASONS;

  const handleSubmit = (values: StockAdjustInput) => {
    setLocalError(null);
    const currentQty = stockMap.get(Number(values.productId)) ?? 0;

    if (!isInbound && values.quantity > currentQty) {
      setLocalError(
        `Số lượng xuất (${formatNumber(values.quantity)}) vượt quá tồn kho khả dụng hiện tại (${formatNumber(currentQty)}).`,
      );
      return;
    }

    activeMutation.mutate(values);
  };

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(next) => {
        if (next) {
          setLocalError(null);
          setProductSearch("");
          open();
        } else {
          close();
        }
      }}
    >
      <DrawerTrigger asChild>
        {compact ? (
          <Button
            size="sm"
            variant="outline"
            className={
              isInbound
                ? "h-8 px-2.5 text-xs text-primary hover:bg-primary/10 hover:text-primary"
                : "h-8 px-2.5 text-xs text-warning hover:bg-warning/10 hover:text-warning"
            }
            disabled={
              !isInbound &&
              defaultProductId !== undefined &&
              (stockMap.get(defaultProductId) ?? 0) <= 0
            }
          >
            {isInbound ? (
              <>
                <ArrowDownToLine className="mr-1 size-3.5" /> Nhập
              </>
            ) : (
              <>
                <ArrowUpFromLine className="mr-1 size-3.5" /> Xuất
              </>
            )}
          </Button>
        ) : (
          <Button
            size="sm"
            variant={isInbound ? "default" : "outline"}
            icon={
              isInbound ? (
                <ArrowDownToLine className="size-4" />
              ) : (
                <ArrowUpFromLine className="size-4" />
              )
            }
          >
            {isInbound ? "Tạo phiếu nhập kho" : "Tạo phiếu xuất kho"}
          </Button>
        )}
      </DrawerTrigger>

      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[520px]">
        {/* Header định danh rõ luồng Nhập / Xuất */}
        <DrawerHeader className="border-b border-border bg-muted/20 px-6 py-4 text-left">
          <div className="flex items-start gap-3 pr-6">
            <div
              className={cn(
                "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl border",
                isInbound
                  ? "border-primary/25 bg-primary/12 text-primary"
                  : "border-warning/30 bg-warning/12 text-warning",
              )}
            >
              {isInbound ? (
                <ArrowDownToLine className="size-5" aria-hidden="true" />
              ) : (
                <ArrowUpFromLine className="size-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <DrawerTitle className="font-display text-lg font-bold text-foreground">
                  {isInbound
                    ? "Phiếu nhập kho hàng hóa"
                    : "Phiếu xuất kho hàng hóa"}
                </DrawerTitle>
                <Badge
                  variant={isInbound ? "success" : "warning"}
                  className="font-mono text-[10px] uppercase tracking-wider"
                >
                  {isInbound ? "INBOUND" : "OUTBOUND"}
                </Badge>
              </div>
              <DrawerDescription className="text-xs leading-relaxed">
                {isInbound
                  ? "Cộng thêm số lượng hàng thực tế vào kho và ghi nhận chứng từ nhập."
                  : "Trừ số lượng hàng xuất khỏi tồn kho và ghi nhận chứng từ xuất."}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        {/* Nội dung biểu mẫu */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Form
            id={formId}
            onSubmit={handleSubmit}
            schema={stockAdjustSchema}
            options={{
              defaultValues: {
                productId: defaultProductId ?? 0,
                quantity: 10,
                reason: "",
              },
            }}
            className="space-y-5"
          >
            {({ register, formState, watch, setValue }) => {
              const selectedProductId = Number(watch("productId") || 0);
              const watchedQuantity = Math.max(
                0,
                Number(watch("quantity") || 0),
              );
              const watchedReason = watch("reason") ?? "";

              const selectedProduct = products.find(
                (p) => p.id === selectedProductId,
              );
              const baseUnit =
                selectedProduct?.productUnits?.find((u) => u.isBaseUnit) ??
                selectedProduct?.productUnits?.[0];

              const currentStock = selectedProductId
                ? (stockMap.get(selectedProductId) ?? 0)
                : 0;
              const projectedStock = isInbound
                ? currentStock + watchedQuantity
                : currentStock - watchedQuantity;
              const isOverStock = !isInbound && watchedQuantity > currentStock;

              const adjustQuantity = (delta: number) => {
                const next = Math.max(1, watchedQuantity + delta);
                setValue("quantity", next, { shouldValidate: true });
                setLocalError(null);
              };

              return (
                <>
                  {/* 1. Bộ chọn sản phẩm có tìm kiếm */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        1. Hàng hóa áp dụng *
                      </label>
                      {selectedProduct && baseUnit?.unit?.name && (
                        <span className="font-mono text-[11px] text-muted-foreground">
                          ĐVT cơ sở:{" "}
                          <strong className="text-foreground">
                            {baseUnit.unit.name}
                          </strong>
                        </span>
                      )}
                    </div>

                    <Popover
                      open={pickerOpen}
                      onOpenChange={(next) => {
                        if (!defaultProductId) setPickerOpen(next);
                      }}
                    >
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          role="combobox"
                          aria-expanded={pickerOpen}
                          aria-label="Chọn sản phẩm nhập hoặc xuất kho"
                          disabled={Boolean(defaultProductId)}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-input bg-card p-3 text-left transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default disabled:opacity-90",
                            formState.errors.productId &&
                              "border-destructive focus-visible:ring-destructive",
                          )}
                        >
                          {selectedProduct ? (
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                                {selectedProduct.imageUrl ? (
                                  <img
                                    src={selectedProduct.imageUrl}
                                    alt={selectedProduct.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <Package className="size-4.5 text-muted-foreground" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-foreground">
                                  {selectedProduct.name}
                                </p>
                                <p className="font-mono text-xs text-muted-foreground">
                                  {selectedProduct.sku}
                                </p>
                              </div>
                              <Badge
                                variant={
                                  currentStock === 0
                                    ? "destructive"
                                    : currentStock <= 10
                                      ? "warning"
                                      : "neutral"
                                }
                                className="shrink-0 font-mono tabular-nums"
                              >
                                Tồn: {formatNumber(currentStock)}
                              </Badge>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
                              <Package className="size-4 shrink-0" />
                              <span>Chọn sản phẩm theo tên hoặc mã SKU...</span>
                            </div>
                          )}
                          {!defaultProductId && (
                            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
                          )}
                        </button>
                      </PopoverTrigger>

                      <PopoverContent
                        align="start"
                        className="w-[var(--radix-popover-trigger-width)] p-0 shadow-lg"
                        style={{ width: "var(--radix-popover-trigger-width)" }}
                      >
                        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                          <Search className="size-3.5 shrink-0 text-muted-foreground" />
                          <input
                            type="text"
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                            placeholder="Tìm tên sản phẩm, SKU, Barcode..."
                            className="w-full bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
                            autoFocus
                          />
                        </div>

                        <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
                          {filteredProducts.length === 0 ? (
                            <p className="py-6 text-center text-xs text-muted-foreground">
                              Không tìm thấy sản phẩm phù hợp.
                            </p>
                          ) : (
                            filteredProducts.map((p) => {
                              const qty = stockMap.get(p.id) ?? 0;
                              const isSelected = p.id === selectedProductId;
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    setValue("productId", p.id, {
                                      shouldValidate: true,
                                    });
                                    setLocalError(null);
                                    setPickerOpen(false);
                                  }}
                                  className={cn(
                                    "flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-colors hover:bg-accent",
                                    isSelected && "bg-accent",
                                  )}
                                >
                                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                    <Check
                                      className={cn(
                                        "size-3.5 shrink-0 text-primary",
                                        isSelected ? "opacity-100" : "opacity-0",
                                      )}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <p className="truncate font-medium text-foreground">
                                        {p.name}
                                      </p>
                                      <p className="font-mono text-[11px] text-muted-foreground">
                                        {p.sku}
                                      </p>
                                    </div>
                                  </div>
                                  <Badge
                                    variant={
                                      qty === 0
                                        ? "destructive"
                                        : qty <= 10
                                          ? "warning"
                                          : "neutral"
                                    }
                                    className="shrink-0 font-mono text-[11px] tabular-nums"
                                  >
                                    {formatNumber(qty)}
                                  </Badge>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </PopoverContent>
                    </Popover>

                    {formState.errors.productId?.message && (
                      <p className="text-xs font-medium text-destructive">
                        {formState.errors.productId.message}
                      </p>
                    )}
                  </div>

                  {/* 2. Bảng đối chiếu tồn kho (Stock Ledger Preview) */}
                  {selectedProductId > 0 && (
                    <div className="grid grid-cols-3 items-center gap-2 rounded-xl border border-border bg-muted/30 p-3.5 text-center">
                      <div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Tồn hiện tại
                        </span>
                        <p className="mt-0.5 font-mono text-lg font-bold text-foreground tabular-nums">
                          {formatNumber(currentStock)}
                        </p>
                      </div>

                      <div className="flex flex-col items-center justify-center border-x border-border px-2">
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {isInbound ? "Nhập thêm" : "Xuất ra"}
                        </span>
                        <p
                          className={cn(
                            "mt-0.5 flex items-center gap-1 font-mono text-base font-bold tabular-nums",
                            isInbound ? "text-primary" : "text-warning",
                          )}
                        >
                          <span>
                            {isInbound ? "+" : "-"}
                            {formatNumber(watchedQuantity)}
                          </span>
                          <ArrowRight className="size-3.5 opacity-60" />
                        </p>
                      </div>

                      <div>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          Sau giao dịch
                        </span>
                        <p
                          className={cn(
                            "mt-0.5 font-mono text-lg font-bold tabular-nums",
                            isOverStock
                              ? "text-destructive"
                              : isInbound
                                ? "text-success"
                                : "text-foreground",
                          )}
                        >
                          {formatNumber(projectedStock)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* 3. Số lượng điều chỉnh + Stepper + Preset Chips */}
                  <div className="space-y-3 rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor={`${formId}-qty`}
                        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                      >
                        2. {isInbound ? "Số lượng nhập thêm *" : "Số lượng xuất kho *"}
                      </label>
                      {!isInbound && currentStock > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setValue("quantity", currentStock, {
                              shouldValidate: true,
                            });
                            setLocalError(null);
                          }}
                          className="cursor-pointer text-xs font-semibold text-warning hover:underline"
                        >
                          Xuất hết ({formatNumber(currentStock)})
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 shrink-0 rounded-lg"
                        onClick={() => adjustQuantity(-1)}
                        disabled={watchedQuantity <= 1}
                        aria-label="Giảm số lượng 1"
                      >
                        <Minus className="size-4" />
                      </Button>

                      <input
                        id={`${formId}-qty`}
                        type="number"
                        min={1}
                        aria-invalid={
                          Boolean(formState.errors.quantity) || isOverStock
                        }
                        {...register("quantity")}
                        className={cn(
                          "h-10 w-full rounded-lg border border-input bg-background px-3 text-center font-mono text-lg font-bold text-foreground tabular-nums shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          (formState.errors.quantity || isOverStock) &&
                            "border-destructive focus-visible:ring-destructive",
                        )}
                      />

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 shrink-0 rounded-lg"
                        onClick={() => adjustQuantity(1)}
                        aria-label="Tăng số lượng 1"
                      >
                        <Plus className="size-4" />
                      </Button>
                    </div>

                    {formState.errors.quantity?.message && (
                      <p className="text-xs font-medium text-destructive">
                        {formState.errors.quantity.message}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="mr-1 text-[11px] text-muted-foreground">
                        Mức nhanh:
                      </span>
                      {[5, 10, 25, 50, 100].map((preset) => {
                        const isActivePreset = watchedQuantity === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setValue("quantity", preset, {
                                shouldValidate: true,
                              });
                              setLocalError(null);
                            }}
                            className={cn(
                              "cursor-pointer rounded-md border px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                              isActivePreset
                                ? "border-primary bg-primary/12 text-primary font-semibold"
                                : "border-border bg-muted/30 text-muted-foreground hover:border-primary/50 hover:text-foreground",
                            )}
                          >
                            {isInbound ? `+${preset}` : preset}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 4. Lý do / Chứng từ kèm gợi ý 1-click */}
                  <div className="space-y-2.5">
                    <Textarea
                      label="3. Lý do / Ghi chú chứng từ"
                      placeholder={
                        isInbound
                          ? "Ví dụ: Nhập lô hàng nhà cung cấp đợt 1..."
                          : "Ví dụ: Xuất chuyển kho nội bộ..."
                      }
                      error={formState.errors["reason"]}
                      registration={register("reason")}
                      className="min-h-[84px]"
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {reasonPresets.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() =>
                            setValue("reason", preset, { shouldDirty: true })
                          }
                          className={cn(
                            "cursor-pointer rounded-md border px-2 py-1 text-[11px] transition-colors",
                            watchedReason === preset
                              ? "border-primary bg-primary/10 font-medium text-primary"
                              : "border-border bg-muted/25 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                          )}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>

                  {localError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                    >
                      {localError}
                    </div>
                  )}
                </>
              );
            }}
          </Form>
        </div>

        {/* Footer tách biệt, nút CTA chính rộng rãi */}
        <DrawerFooter className="flex-row items-center justify-between gap-3 border-t border-border bg-muted/25 px-6 py-4">
          <DrawerClose asChild>
            <Button variant="outline" size="default" type="button">
              Đóng
            </Button>
          </DrawerClose>
          <Button
            form={formId}
            type="submit"
            size="default"
            className="flex-1 sm:flex-none sm:min-w-44"
            variant={isInbound ? "default" : "destructive"}
            isLoading={activeMutation.isPending}
          >
            {isInbound ? "Xác nhận nhập kho" : "Xác nhận xuất kho"}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
