import { Ban, PackageCheck, RefreshCw, ShoppingBag } from "lucide-react";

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
} from "@/components/ui/drawer";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { Skeleton } from "@/components/ui/skeleton";
import {
  orderStatusMeta,
  useCancelOrder,
} from "@/features/orders/api/orders-api";
import type { Order, Product } from "@/types/api";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

import { useMyOrders } from "../api/shop-orders-api";
import { useShopCartStore } from "../store/shop-cart-store";

type ShopMyOrdersDrawerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  allProducts: Product[];
  onOpenCart: () => void;
};

export const ShopMyOrdersDrawer = ({
  open,
  onOpenChange,
  allProducts,
  onOpenCart,
}: ShopMyOrdersDrawerProps) => {
  const { addNotification } = useNotifications();
  const addItem = useShopCartStore((s) => s.addItem);
  const myOrdersQuery = useMyOrders(open);

  const cancelMutation = useCancelOrder({
    mutationConfig: {
      onSuccess: () => {
        myOrdersQuery.refetch();
        addNotification({
          type: "success",
          title: "Đã hủy đơn hàng thành công",
          message: "Số lượng hàng đã được hoàn về kho.",
        });
      },
    },
  });

  const orders = myOrdersQuery.data?.data ?? [];

  const handleReorder = (order: Order) => {
    let addedCount = 0;
    for (const item of order.items ?? []) {
      const prod = allProducts.find((p) => p.id === item.productId);
      if (prod) {
        addItem(prod, undefined, item.quantity);
        addedCount += 1;
      }
    }
    if (addedCount > 0) {
      addNotification({
        type: "success",
        title: "Đã thêm sản phẩm vào giỏ hàng",
        message: `Đã sao chép ${addedCount} mặt hàng từ đơn ${order.orderCode}.`,
      });
      onOpenChange(false);
      onOpenCart();
    } else {
      addNotification({
        type: "warning",
        title: "Không thể mua lại",
        message: "Các sản phẩm trong đơn này hiện không còn trên gian hàng.",
      });
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[540px]">
        <DrawerHeader className="border-b border-border bg-muted/20 px-6 py-4 text-left">
          <DrawerTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <PackageCheck className="size-5 text-primary" />
            <span>Đơn hàng của tôi ({orders.length})</span>
          </DrawerTitle>
          <DrawerDescription className="text-xs">
            Xem lại lịch sử mua sắm và đặt lại nhanh trong 1 chạm
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {myOrdersQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-32 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : myOrdersQuery.isError ? (
            <ErrorState
              title="Không tải được lịch sử đơn hàng"
              onRetry={() => myOrdersQuery.refetch()}
              isRetrying={myOrdersQuery.isFetching}
            />
          ) : orders.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="Bạn chưa có đơn hàng nào"
              description="Các đơn hàng bạn đặt sau khi đăng nhập sẽ được lưu đầy đủ tại đây."
              className="border-none py-12"
            />
          ) : (
            <div className="space-y-4">
              {orders.map((ord) => {
                const st = orderStatusMeta[ord.status];
                return (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                      <div>
                        <span className="font-mono text-sm font-bold text-foreground">
                          {ord.orderCode}
                        </span>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {formatDateTime(ord.createdAt)}
                        </p>
                      </div>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {ord.items?.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate text-foreground">
                            <strong className="font-mono">
                              {formatNumber(item.quantity)}×
                            </strong>{" "}
                            {item.productName}
                          </span>
                          <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                            {formatCurrency(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                      <div className="text-xs">
                        <span className="text-muted-foreground">Tổng cộng: </span>
                        <span className="font-mono text-sm font-extrabold text-primary tabular-nums">
                          {formatCurrency(ord.totalAmount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => handleReorder(ord)}
                          icon={<RefreshCw className="size-3" />}
                        >
                          Mua lại
                        </Button>

                        {ord.status !== "CANCELLED" && (
                          <ConfirmationDialog
                            icon="danger"
                            isDone={cancelMutation.isSuccess}
                            title={`Hủy đơn ${ord.orderCode}?`}
                            body="Bạn có chắc muốn hủy đơn hàng này? Hàng hóa sẽ được hoàn lại tồn kho."
                            triggerButton={
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-8 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                                icon={<Ban className="size-3" />}
                              >
                                Hủy đơn
                              </Button>
                            }
                            confirmButton={
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                isLoading={cancelMutation.isPending}
                                onClick={() =>
                                  cancelMutation.mutate({ orderId: ord.id })
                                }
                              >
                                Xác nhận hủy
                              </Button>
                            }
                          />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <DrawerFooter className="border-t border-border bg-muted/25 px-6 py-3.5">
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
