import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  LogIn,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { Form, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { useCurrentUser } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useCreateShopOrder } from "@/features/orders/api/orders-api";
import type { Order } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

import { useShopCartStore } from "../store/shop-cart-store";

const checkoutSchema = z.object({
  customerName: z.string().min(1, "Vui lòng nhập họ và tên khách hàng"),
  customerPhone: z
    .string()
    .min(9, "Số điện thoại tối thiểu 9 chữ số")
    .regex(/^[0-9+\s.-]+$/, "Số điện thoại không hợp lệ"),
  note: z.string().optional().nullable(),
});

type CheckoutFormInput = z.infer<typeof checkoutSchema>;

type ShopCartDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stockMap: Map<number, number>;
  onOpenAuth: () => void;
};

export const ShopCartDrawer = ({
  open,
  onOpenChange,
  stockMap,
  onOpenAuth,
}: ShopCartDrawerProps) => {
  const queryClient = useQueryClient();
  const { addNotification } = useNotifications();
  const { items, updateQuantity, removeItem, clearCart } = useShopCartStore();
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const isLoggedIn = Boolean(token || refreshToken);
  const meQuery = useCurrentUser();
  const currentUser = meQuery.data?.data;
  const isAdmin = Boolean(
    currentUser?.roles?.some((r) => r.name === "ROLE_ADMIN"),
  );

  const [step, setStep] = React.useState<"cart" | "checkout" | "success">(
    "cart",
  );
  const [paymentMethod, setPaymentMethod] = React.useState<"cod" | "bank">(
    "cod",
  );
  const [completedOrder, setCompletedOrder] = React.useState<Order | null>(
    null,
  );
  const [copiedCode, setCopiedCode] = React.useState(false);
  const [stockError, setStockError] = React.useState<string | null>(null);

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const grandTotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const createOrderMutation = useCreateShopOrder({
    mutationConfig: {
      onSuccess: (res) => {
        setCompletedOrder(res.data);
        clearCart();
        setStockError(null);
        setStep("success");
        queryClient.invalidateQueries({ queryKey: ["orders", "my"] });
        addNotification({
          type: "success",
          title: "Đặt hàng thành công!",
          message: res.data?.orderCode
            ? `Mã đơn hàng của bạn là ${res.data.orderCode}`
            : undefined,
        });
      },
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      if (step === "success") {
        setStep("cart");
        setCompletedOrder(null);
      }
      setStockError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleCheckoutSubmit = (values: CheckoutFormInput) => {
    if (isAdmin) {
      addNotification({
        type: "warning",
        title: "Không được phép mua hàng",
        message: "Tài khoản Quản trị viên không được phép đặt mua hàng tại cửa hàng.",
      });
      return;
    }
    setStockError(null);

    const qtyByProd = new Map<number, number>();
    for (const item of items) {
      qtyByProd.set(
        item.productId,
        (qtyByProd.get(item.productId) ?? 0) + item.quantity,
      );
    }
    for (const [pid, reqQty] of qtyByProd.entries()) {
      const avail = stockMap.get(pid) ?? 0;
      if (reqQty > avail) {
        const matched = items.find((i) => i.productId === pid);
        setStockError(
          `Sản phẩm "${matched?.productName}" chỉ còn ${formatNumber(avail)} sản phẩm trong kho (bạn đang chọn ${formatNumber(reqQty)}).`,
        );
        return;
      }
    }

    const paymentLabel =
      paymentMethod === "cod" ? "Tiền mặt" : "Chuyển khoản ngân hàng";

    const combinedNote = [
      `Thanh toán: ${paymentLabel}`,
      values.note?.trim() ? `Ghi chú: ${values.note.trim()}` : null,
    ]
      .filter(Boolean)
      .join(" | ");

    createOrderMutation.mutate({
      data: {
        customerName: values.customerName.trim(),
        customerPhone: values.customerPhone.trim(),
        note: combinedNote,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          unitPrice: i.price,
        })),
      },
    });
  };

  const copyOrderCode = () => {
    if (!completedOrder?.orderCode) return;
    navigator.clipboard?.writeText(completedOrder.orderCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <Drawer open={open} onOpenChange={handleClose}>
      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[500px]">
        <DrawerHeader className="border-b border-border bg-muted/20 px-6 py-4 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            {step === "checkout" && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={() => setStep("cart")}
                aria-label="Quay lại giỏ hàng"
              >
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <div>
              <DrawerTitle className="font-display text-lg font-bold text-foreground">
                {step === "cart" && `Giỏ hàng của bạn (${totalItems})`}
                {step === "checkout" && "Thông tin đặt hàng & Thanh toán"}
                {step === "success" && "Đặt hàng thành công"}
              </DrawerTitle>
              <DrawerDescription className="text-xs">
                {step === "cart" && "Kiểm tra sản phẩm và số lượng trước khi đặt"}
                {step === "checkout" &&
                  "Nhập thông tin liên hệ để hoàn tất đơn hàng"}
                {step === "success" &&
                  "Đơn hàng của bạn đã được ghi nhận trên hệ thống"}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        {/* Nội dung theo từng bước */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {isAdmin ? (
            <EmptyState
              icon={ShieldAlert}
              title="Tài khoản Quản trị viên không được mua hàng"
              description="Tài khoản Admin chỉ dùng để quản trị kho và bán hàng tại quầy POS (/app/pos), không hỗ trợ đặt mua hàng trên cửa hàng online."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleClose(false)}
                >
                  Đóng
                </Button>
              }
              className="border-none py-12"
            />
          ) : (
            <>
          {step === "cart" &&
            (items.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="Giỏ hàng đang trống"
                description="Chọn thêm thực phẩm, bánh kẹo, đồ uống và hàng tiêu dùng giá tốt vào giỏ hàng nhé."
                action={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleClose(false)}
                  >
                    Tiếp tục mua sắm
                  </Button>
                }
                className="border-none py-12"
              />
            ) : (
              <div className="divide-y divide-border">
                {items.map((item) => {
                  const available = stockMap.get(item.productId) ?? 0;
                  const exceeds = item.quantity > available;
                  return (
                    <div
                      key={item.lineId}
                      className="flex gap-3.5 py-3.5 first:pt-0"
                    >
                      <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                        {item.productImageUrl ? (
                          <img
                            src={item.productImageUrl}
                            alt={item.productName}
                            className="size-full object-cover"
                          />
                        ) : (
                          <Package className="size-6 text-muted-foreground" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {item.productName}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <Badge
                                variant="neutral"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                {item.unitName}
                              </Badge>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {formatCurrency(item.price)}
                              </span>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => removeItem(item.lineId)}
                            aria-label={`Xóa ${item.productName}`}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <div className="inline-flex items-center rounded-md border border-input bg-card">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.lineId, item.quantity - 1)
                              }
                              aria-label="Giảm số lượng"
                              className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.lineId, item.quantity + 1)
                              }
                              disabled={item.quantity >= available}
                              aria-label="Tăng số lượng"
                              className="flex size-7 cursor-pointer items-center justify-center text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>

                          <span className="font-mono text-sm font-bold text-primary tabular-nums">
                            {formatCurrency(item.price * item.quantity)}
                          </span>
                        </div>

                        {exceeds && (
                          <p className="text-[11px] font-medium text-destructive">
                            Vượt quá tồn kho hiện tại ({formatNumber(available)})
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}

          {step === "checkout" && (
            <div className="space-y-5">
              {!isLoggedIn && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-dashed border-primary/35 bg-primary/5 px-3.5 py-2.5 text-xs">
                  <span className="text-muted-foreground">
                    Đăng nhập để tự động lưu vào <strong className="text-foreground">Đơn hàng của tôi</strong>.
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 shrink-0 text-xs"
                    onClick={onOpenAuth}
                    icon={<LogIn className="size-3" />}
                  >
                    Đăng nhập
                  </Button>
                </div>
              )}

              {/* Phương thức thanh toán */}
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Phương thức thanh toán
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("cod")}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-xs transition-all",
                      paymentMethod === "cod"
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40",
                    )}
                  >
                    <Banknote className="size-4 shrink-0 text-primary" />
                    <div>
                      <span className="block font-semibold text-foreground">
                        Tiền mặt
                      </span>
                      <span className="text-[11px]">Thanh toán trực tiếp</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod("bank")}
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-xs transition-all",
                      paymentMethod === "bank"
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40",
                    )}
                  >
                    <Landmark className="size-4 shrink-0 text-primary" />
                    <div>
                      <span className="block font-semibold text-foreground">
                        Chuyển khoản
                      </span>
                      <span className="text-[11px]">Xác nhận nhanh</span>
                    </div>
                  </button>
                </div>
              </div>

              <Form
                key={currentUser?.id ?? "guest"}
                id="shop-checkout-form"
                onSubmit={handleCheckoutSubmit}
                schema={checkoutSchema}
                options={{
                  defaultValues: {
                    customerName: currentUser?.fullName ?? "",
                    customerPhone: "",
                    note: "",
                  },
                }}
                className="space-y-3.5"
              >
                {({ register, formState }) => (
                  <>
                    <Input
                      label="Họ và tên *"
                      placeholder="Nguyễn Văn A"
                      error={formState.errors["customerName"]}
                      registration={register("customerName")}
                    />
                    <Input
                      label="Số điện thoại liên hệ *"
                      placeholder="0987654321"
                      error={formState.errors["customerPhone"]}
                      registration={register("customerPhone")}
                      className="font-mono"
                    />
                    <Textarea
                      label="Ghi chú đơn hàng (Tùy chọn)"
                      placeholder="Giao giờ hành chính, gọi trước 15 phút..."
                      error={formState.errors["note"]}
                      registration={register("note")}
                    />

                    {stockError && (
                      <div
                        role="alert"
                        className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
                      >
                        {stockError}
                      </div>
                    )}
                  </>
                )}
              </Form>
            </div>
          )}

          {step === "success" && completedOrder && (
            <div className="space-y-5 py-2 text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success/15 text-success">
                <CheckCircle2 className="size-8" />
              </div>

              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-foreground">
                  Đặt hàng thành công!
                </h3>
                <p className="text-xs text-muted-foreground">
                  Đơn hàng của bạn đã được lưu vào hệ thống của siêu thị.
                </p>
              </div>

              <div className="rounded-xl border border-primary/25 bg-primary/8 p-4 space-y-2">
                <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Mã theo dõi đơn hàng
                </span>
                <div className="flex items-center justify-center gap-2">
                  <span className="font-mono text-lg font-extrabold text-primary">
                    {completedOrder.orderCode}
                  </span>
                  <button
                    type="button"
                    onClick={copyOrderCode}
                    className="cursor-pointer rounded-md border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground"
                    title="Sao chép mã đơn"
                    aria-label="Sao chép mã đơn hàng"
                  >
                    {copiedCode ? (
                      <Check className="size-3.5 text-success" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                </div>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {formatDateTime(completedOrder.createdAt)}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Người nhận:</span>
                  <span className="font-semibold text-foreground">
                    {completedOrder.customerName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Điện thoại:</span>
                  <span className="font-mono font-semibold text-foreground">
                    {completedOrder.customerPhone}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span className="font-semibold text-foreground">
                    Tổng thanh toán:
                  </span>
                  <span className="font-mono text-sm font-extrabold text-primary tabular-nums">
                    {formatCurrency(completedOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Footer theo từng bước */}
        {!isAdmin && (
        <DrawerFooter className="border-t border-border bg-muted/25 px-6 py-4">
          {step === "cart" && items.length > 0 && (
            <div className="w-full space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-foreground">
                  Tổng tạm tính
                </span>
                <span className="font-mono text-xl font-extrabold text-primary tabular-nums">
                  {formatCurrency(grandTotal)}
                </span>
              </div>
              <Button
                type="button"
                className="h-11 w-full font-semibold"
                onClick={() => setStep("checkout")}
              >
                Tiến hành đặt hàng ({totalItems} sản phẩm)
              </Button>
            </div>
          )}

          {step === "checkout" && (
            <div className="flex w-full items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("cart")}
              >
                Quay lại
              </Button>
              <Button
                form="shop-checkout-form"
                type="submit"
                className="flex-1 font-semibold"
                isLoading={createOrderMutation.isPending}
              >
                Xác nhận đặt hàng • {formatCurrency(grandTotal)}
              </Button>
            </div>
          )}

          {step === "success" && (
            <Button
              type="button"
              className="w-full font-semibold"
              onClick={() => handleClose(false)}
            >
              Tiếp tục mua sắm
            </Button>
          )}
        </DrawerFooter>
        )}
      </DrawerContent>
    </Drawer>
  );
};
