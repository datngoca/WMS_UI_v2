import { Ban, Eye, Plus, ReceiptText, Trash2 } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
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
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { useCustomers } from "@/features/customers/api/customers-api";
import { useInventories } from "@/features/inventory/api/get-inventories";
import { useProducts } from "@/features/products/api/get-products";
import type { Order } from "@/types/api";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

import {
  type CreateOrderInput,
  createOrderSchema,
  orderStatusMeta,
  useCancelOrder,
  useCreateOrder,
} from "../api/orders-api";

export const CreateOrderDrawer = () => {
  const { addNotification } = useNotifications();
  const [stockWarning, setStockWarning] = React.useState<string | null>(null);

  const customersQuery = useCustomers({ page: 1, size: 100 });
  const productsQuery = useProducts({ page: 1, size: 100 });
  const inventoriesQuery = useInventories({ page: 1, size: 100 });

  const customers = React.useMemo(
    () => customersQuery.data?.data ?? [],
    [customersQuery.data],
  );
  const products = React.useMemo(
    () => productsQuery.data?.data ?? [],
    [productsQuery.data],
  );
  const inventories = React.useMemo(
    () => inventoriesQuery.data?.data ?? [],
    [inventoriesQuery.data],
  );

  const stockMap = React.useMemo(() => {
    const m = new Map<number, number>();
    for (const inv of inventories) {
      m.set(inv.productId, inv.quantity);
    }
    return m;
  }, [inventories]);

  const createMutation = useCreateOrder({
    mutationConfig: {
      onSuccess: (res) => {
        setStockWarning(null);
        addNotification({
          type: "success",
          title: res.message || "Tạo đơn xuất bán thành công",
          message: res.data?.orderCode
            ? `Mã đơn: ${res.data.orderCode}`
            : undefined,
        });
      },
    },
  });

  const handleSubmit = (values: CreateOrderInput) => {
    setStockWarning(null);

    // Cộng dồn số lượng theo từng productId để kiểm tra tồn khả dụng
    const requestedByProd = new Map<number, number>();
    for (const item of values.items) {
      const pid = Number(item.productId);
      requestedByProd.set(
        pid,
        (requestedByProd.get(pid) ?? 0) + Number(item.quantity),
      );
    }

    for (const [pid, reqQty] of requestedByProd.entries()) {
      const available = stockMap.get(pid) ?? 0;
      if (reqQty > available) {
        const prod = products.find((p) => p.id === pid);
        setStockWarning(
          `Sản phẩm "${prod?.name ?? `#${pid}`}" không đủ tồn kho (Cần: ${reqQty}, Hiện tồn: ${available}). Hãy tạo phiếu nhập kho trước.`,
        );
        return;
      }
    }

    createMutation.mutate({ data: values });
  };

  return (
    <FormDrawer
      size="lg"
      isDone={createMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Tạo đơn bán hàng
        </Button>
      }
      title="Tạo đơn xuất bán (POS)"
      description="Hệ thống sẽ tự động sinh mã đơn ORD-*, trừ số lượng tồn kho và lưu lịch sử xuất bán."
      submitButton={
        <Button
          form="create-order-form"
          type="submit"
          size="sm"
          isLoading={createMutation.isPending}
        >
          Xác nhận đơn & Xuất kho
        </Button>
      }
    >
      <Form
        id="create-order-form"
        onSubmit={handleSubmit}
        schema={createOrderSchema}
        options={{
          defaultValues: {
            customerId: null,
            customerName: "",
            customerPhone: "",
            note: "",
            items: [
              {
                productId: 0,
                quantity: 1,
                unitPrice: 0,
              },
            ],
          } as CreateOrderInput,
        }}
        className="space-y-6"
      >
        {({ register, formState, watch, setValue }) => {
          const watchedItems = watch("items") ?? [];
          const watchedCustomerId = watch("customerId");

          const grandTotal = watchedItems.reduce((sum, item) => {
            const qty = Number(item.quantity) || 0;
            const price = Number(item.unitPrice) || 0;
            return sum + qty * price;
          }, 0);

          const handleSelectCustomer = (cidStr: string) => {
            if (!cidStr) {
              setValue("customerId", null);
              return;
            }
            const cid = Number(cidStr);
            const found = customers.find((c) => c.id === cid);
            setValue("customerId", cid);
            if (found) {
              setValue("customerName", found.name);
              setValue("customerPhone", found.phone ?? "");
            }
          };

          const handleSelectProduct = (idx: number, pidStr: string) => {
            const pid = Number(pidStr);
            const prod = products.find((p) => p.id === pid);
            const baseUnit =
              prod?.productUnits?.find((u) => u.isBaseUnit) ??
              prod?.productUnits?.[0];
            const next = [...watchedItems];
            next[idx] = {
              ...next[idx],
              productId: pid,
              unitPrice: baseUnit?.price ?? 0,
            };
            setValue("items", next, { shouldValidate: true });
          };

          const addItemRow = () => {
            setValue("items", [
              ...watchedItems,
              { productId: 0, quantity: 1, unitPrice: 0 },
            ]);
          };

          const removeItemRow = (idx: number) => {
            setValue(
              "items",
              watchedItems.filter((_, i) => i !== idx),
            );
          };

          return (
            <>
              {/* Thông tin khách hàng */}
              <div className="space-y-3">
                <h3 className="font-display text-sm font-bold text-foreground border-b border-border pb-2">
                  1. Thông tin khách hàng
                </h3>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">
                    Chọn nhanh từ Danh bạ khách hàng (Tùy chọn)
                  </label>
                  <select
                    aria-label="Chọn khách hàng có sẵn"
                    value={watchedCustomerId ?? ""}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">-- Khách lẻ / Nhập thủ công --</option>
                    {customers
                      .filter((c) => c.active !== false)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          [{c.code}] {c.name} {c.phone ? `- ${c.phone}` : ""}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Input
                    label="Tên khách hàng"
                    placeholder="Nguyễn Văn A (bỏ trống = Khách lẻ)"
                    error={formState.errors["customerName"]}
                    registration={register("customerName")}
                  />
                  <Input
                    label="Số điện thoại"
                    placeholder="0987654321"
                    error={formState.errors["customerPhone"]}
                    registration={register("customerPhone")}
                    className="font-mono"
                  />
                </div>

                <Textarea
                  label="Ghi chú đơn hàng"
                  placeholder="Ghi chú giao nhận, xuất hóa đơn..."
                  error={formState.errors["note"]}
                  registration={register("note")}
                />
              </div>

              {/* Chi tiết mặt hàng */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-foreground">
                      2. Danh sách mặt hàng xuất bán *
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Đơn giá được điền tự động theo ĐVT cơ sở và có thể điều chỉnh linh hoạt
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addItemRow}
                    icon={<Plus className="size-3.5" />}
                  >
                    Thêm dòng hàng
                  </Button>
                </div>

                <div className="space-y-3">
                  {watchedItems.map((item, idx) => {
                    const itemErr = formState.errors.items?.[idx];
                    const available = item.productId
                      ? (stockMap.get(Number(item.productId)) ?? 0)
                      : null;
                    const lineSubtotal =
                      (Number(item.quantity) || 0) *
                      (Number(item.unitPrice) || 0);

                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-semibold text-muted-foreground">
                            Mặt hàng #{idx + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            {available !== null && (
                              <Badge
                                variant={
                                  available === 0
                                    ? "destructive"
                                    : available <= 10
                                      ? "warning"
                                      : "neutral"
                                }
                                className="font-mono"
                              >
                                Kho còn: {formatNumber(available)}
                              </Badge>
                            )}
                            {watchedItems.length > 1 && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="size-7 p-0 text-destructive"
                                onClick={() => removeItemRow(idx)}
                                aria-label="Xóa mặt hàng khỏi đơn"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-xs font-medium text-foreground">
                            Sản phẩm *
                          </label>
                          <select
                            aria-label="Chọn sản phẩm bán"
                            value={item.productId || ""}
                            onChange={(e) =>
                              handleSelectProduct(idx, e.target.value)
                            }
                            className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <option value="">-- Chọn sản phẩm --</option>
                            {products.map((p) => {
                              const st = stockMap.get(p.id) ?? 0;
                              return (
                                <option key={p.id} value={p.id}>
                                  [{p.sku}] {p.name} (Tồn: {st})
                                </option>
                              );
                            })}
                          </select>
                          {itemErr?.productId?.message && (
                            <p className="text-xs text-destructive">
                              {itemErr.productId.message}
                            </p>
                          )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-3 items-end">
                          <Input
                            type="number"
                            min={1}
                            label="Số lượng *"
                            error={itemErr?.quantity}
                            registration={register(
                              `items.${idx}.quantity` as const,
                            )}
                            className="font-mono tabular-nums"
                          />
                          <Input
                            type="number"
                            min={0}
                            step="100"
                            label="Đơn giá (VND) *"
                            error={itemErr?.unitPrice}
                            registration={register(
                              `items.${idx}.unitPrice` as const,
                            )}
                            className="font-mono tabular-nums"
                          />
                          <div className="rounded-lg border border-border bg-card px-3 py-2 text-right">
                            <span className="block text-[11px] text-muted-foreground">
                              Thành tiền
                            </span>
                            <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                              {formatCurrency(lineSubtotal)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tổng tiền */}
              <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/8 px-4 py-3.5">
                <span className="font-display text-sm font-bold text-foreground">
                  Tổng thanh toán đơn hàng
                </span>
                <span className="font-mono text-xl font-extrabold text-primary tabular-nums">
                  {formatCurrency(grandTotal)}
                </span>
              </div>

              {stockWarning && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                >
                  {stockWarning}
                </div>
              )}
            </>
          );
        }}
      </Form>
    </FormDrawer>
  );
};

export const CancelOrderDialog = ({ order }: { order: Order }) => {
  const { addNotification } = useNotifications();
  const cancelMutation = useCancelOrder({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã hủy đơn và hoàn lại tồn kho",
        });
      },
    },
  });

  if (order.status === "CANCELLED") return null;

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={cancelMutation.isSuccess}
      title={`Hủy đơn hàng ${order.orderCode}`}
      body={`Khi hủy đơn hàng này, hệ thống sẽ tự động cộng hoàn trả toàn bộ số lượng sản phẩm (${order.items?.length ?? 0} mặt hàng) về lại tồn kho. Bạn có chắc chắn muốn tiếp tục?`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="h-8 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Hủy đơn hàng ${order.orderCode}`}
          title="Hủy đơn & Hoàn kho"
        >
          <Ban className="mr-1 size-3.5" />
          Hủy đơn
        </Button>
      }
      confirmButton={
        <Button
          size="sm"
          variant="destructive"
          type="button"
          isLoading={cancelMutation.isPending}
          onClick={() => cancelMutation.mutate({ orderId: order.id })}
        >
          Xác nhận hủy & Hoàn kho
        </Button>
      }
    />
  );
};

export const OrderDetailDrawer = ({ order }: { order: Order }) => {
  const st = orderStatusMeta[order.status];

  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Xem chi tiết đơn hàng ${order.orderCode}`}
          title="Xem chi tiết hóa đơn"
        >
          <Eye className="size-3.5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[600px]">
        <DrawerHeader className="border-b border-border px-6 py-4 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" className="font-mono">
              {order.orderCode}
            </Badge>
            <Badge variant={st.variant}>{st.label}</Badge>
          </div>
          <DrawerTitle className="mt-1 font-display text-lg font-bold flex items-center gap-2">
            <ReceiptText className="size-5 text-primary" />
            <span>Chi tiết phiếu xuất bán</span>
          </DrawerTitle>
          <DrawerDescription>
            Ngày lập: {formatDateTime(order.createdAt)}
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <dl className="grid gap-3 sm:grid-cols-2 text-xs">
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <dt className="text-muted-foreground">Khách hàng</dt>
              <dd className="mt-0.5 text-sm font-semibold text-foreground">
                {order.customerName || "Khách lẻ"}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-3">
              <dt className="text-muted-foreground">Số điện thoại</dt>
              <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                {order.customerPhone || "—"}
              </dd>
            </div>
            {order.note && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 sm:col-span-2">
                <dt className="text-muted-foreground">Ghi chú đơn hàng</dt>
                <dd className="mt-0.5 text-foreground">{order.note}</dd>
              </div>
            )}
          </dl>

          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-foreground">
              Danh sách sản phẩm ({order.items?.length ?? 0})
            </h3>
            <div className="overflow-hidden rounded-xl border border-border">
              <table className="w-full text-xs">
                <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Sản phẩm</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">SL</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Đơn giá</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {order.items?.map((item) => (
                    <tr key={item.id} className="bg-card">
                      <td className="px-3.5 py-2.5">
                        <p className="font-semibold text-foreground">
                          {item.productName}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {item.productSku}
                        </p>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                        {formatNumber(item.quantity)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums">
                        {formatCurrency(item.unitPrice)}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-foreground tabular-nums">
                        {formatCurrency(item.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-primary/25 bg-primary/8 px-4 py-3.5">
            <span className="font-display text-sm font-bold text-foreground">
              Tổng cộng giá trị đơn
            </span>
            <span className="font-mono text-xl font-extrabold text-primary tabular-nums">
              {formatCurrency(order.totalAmount)}
            </span>
          </div>
        </div>

        <DrawerFooter className="border-t border-border bg-muted/30 px-6 py-3.5 flex items-center justify-between">
          <CancelOrderDialog order={order} />
          <DrawerClose asChild>
            <Button variant="outline" size="sm">
              Đóng
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
