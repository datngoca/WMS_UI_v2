import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { useProducts } from "@/features/products/api/get-products";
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

export const StockMovementDrawer = ({
  mode,
  defaultProductId,
  compact = false,
}: StockMovementDrawerProps) => {
  const isInbound = mode === "inbound";
  const { addNotification } = useNotifications();
  const [localError, setLocalError] = React.useState<string | null>(null);

  const productsQuery = useProducts({ page: 1, size: 100 });
  const inventoriesQuery = useInventories({ page: 1, size: 100 });

  const products = productsQuery.data?.data ?? [];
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

  const addMutation = useAddStock({
    mutationConfig: {
      onSuccess: (res) => {
        setLocalError(null);
        addNotification({
          type: "success",
          title: res.message || "Nhập kho thành công",
        });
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
      },
    },
  });

  const activeMutation = isInbound ? addMutation : removeMutation;
  const formId = `${mode}-stock-${defaultProductId ?? "general"}`;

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
    <FormDrawer
      isDone={activeMutation.isSuccess}
      triggerButton={
        compact ? (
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
        )
      }
      title={isInbound ? "Phiếu nhập kho hàng hóa" : "Phiếu xuất kho hàng hóa"}
      description={
        isInbound
          ? "Cộng thêm số lượng hàng thực tế vào tồn kho và lưu nhật ký INBOUND."
          : "Trừ số lượng hàng xuất khỏi kho và lưu nhật ký OUTBOUND."
      }
      submitButton={
        <Button
          form={formId}
          type="submit"
          size="sm"
          variant={isInbound ? "default" : "destructive"}
          isLoading={activeMutation.isPending}
        >
          {isInbound ? "Xác nhận nhập kho" : "Xác nhận xuất kho"}
        </Button>
      }
    >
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
        className="space-y-4"
      >
        {({ register, formState, watch, setValue }) => {
          const selectedProductId = Number(watch("productId") || 0);
          const watchedQuantity = Number(watch("quantity") || 0);
          const currentStock = selectedProductId
            ? (stockMap.get(selectedProductId) ?? 0)
            : 0;
          const projectedStock = isInbound
            ? currentStock + Math.max(0, watchedQuantity)
            : currentStock - Math.max(0, watchedQuantity);

          return (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-foreground">
                  Sản phẩm *
                </label>
                <select
                  aria-label="Chọn sản phẩm nhập hoặc xuất kho"
                  disabled={Boolean(defaultProductId)}
                  {...register("productId")}
                  className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-70"
                >
                  <option value={0}>-- Chọn sản phẩm trong danh mục --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.sku}] {p.name} (Tồn: {stockMap.get(p.id) ?? 0})
                    </option>
                  ))}
                </select>
                {formState.errors.productId?.message && (
                  <p className="text-xs font-medium text-destructive">
                    {formState.errors.productId.message}
                  </p>
                )}
              </div>

              {selectedProductId > 0 && (
                <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">Tồn hiện tại:</span>
                    <p className="mt-0.5 font-mono text-base font-bold text-foreground tabular-nums">
                      {formatNumber(currentStock)}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-muted-foreground">Dự kiến sau phiếu:</span>
                    <div className="mt-0.5 flex items-center justify-end gap-1.5">
                      <Badge
                        variant={
                          projectedStock < 0
                            ? "destructive"
                            : isInbound
                              ? "success"
                              : "warning"
                        }
                        className="font-mono text-sm tabular-nums"
                      >
                        {formatNumber(projectedStock)}
                      </Badge>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Input
                  type="number"
                  min={1}
                  label={
                    isInbound
                      ? "Số lượng nhập thêm *"
                      : "Số lượng xuất kho *"
                  }
                  error={formState.errors["quantity"]}
                  registration={register("quantity")}
                  className="font-mono tabular-nums"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground mr-1">
                    Chọn nhanh:
                  </span>
                  {[5, 10, 25, 50, 100].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setValue("quantity", preset, { shouldValidate: true })
                      }
                      className="cursor-pointer rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      {isInbound ? `+${preset}` : preset}
                    </button>
                  ))}
                </div>
              </div>

              <Textarea
                label="Lý do / Ghi chú chứng từ"
                placeholder={
                  isInbound
                    ? "Ví dụ: Nhập lô hàng nhà cung cấp đợt 1..."
                    : "Ví dụ: Xuất chuyển kho nội bộ / xuất hủy hàng lỗi..."
                }
                error={formState.errors["reason"]}
                registration={register("reason")}
              />

              {localError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs font-medium text-destructive"
                >
                  {localError}
                </div>
              )}
            </>
          );
        }}
      </Form>
    </FormDrawer>
  );
};
