import {
  CheckCircle2,
  Package,
  Search,
  Truck,
  XCircle,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { orderStatusMeta } from "@/features/orders/api/orders-api";
import type { Order } from "@/types/api";
import { formatCurrency, formatDateTime, formatNumber } from "@/utils/format";

import { trackOrderByCode } from "../api/shop-orders-api";

type ShopOrderTrackingModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export const ShopOrderTrackingModal = ({
  open,
  onOpenChange,
}: ShopOrderTrackingModalProps) => {
  const [code, setCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [order, setOrder] = React.useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setErrorMsg(null);
    setOrder(null);
    try {
      const res = await trackOrderByCode(cleaned);
      setOrder(res.data);
    } catch {
      setErrorMsg(
        `Không tìm thấy đơn hàng với mã "${cleaned}". Vui lòng kiểm tra lại mã đơn.`,
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader className="text-left">
          <DialogTitle className="flex items-center gap-2 font-display text-lg font-bold">
            <Truck className="size-5 text-primary" />
            <span>Tra cứu trạng thái đơn hàng</span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Nhập mã đơn hàng (ví dụ: ORD-20261211-XXXXX) để kiểm tra tình trạng đóng gói và giao hàng.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleTrack} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Nhập mã ORD-..."
              aria-label="Mã đơn hàng cần tra cứu"
              className="flex h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 font-mono text-sm uppercase text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
          <Button type="submit" isLoading={loading} className="h-10 px-4">
            Tra cứu
          </Button>
        </form>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
          >
            {errorMsg}
          </div>
        )}

        {order && (
          <div className="space-y-4 rounded-xl border border-border bg-muted/25 p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <span className="font-mono text-sm font-bold text-foreground">
                  {order.orderCode}
                </span>
                <p className="font-mono text-[11px] text-muted-foreground">
                  Ngày đặt: {formatDateTime(order.createdAt)}
                </p>
              </div>
              <Badge variant={orderStatusMeta[order.status].variant}>
                {orderStatusMeta[order.status].label}
              </Badge>
            </div>

            {/* Visual Timeline */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg border border-primary/30 bg-primary/8 p-2">
                <CheckCircle2 className="mx-auto size-4 text-primary" />
                <span className="mt-1 block font-semibold text-foreground">
                  Đã tiếp nhận
                </span>
              </div>
              <div className="rounded-lg border border-border bg-card p-2">
                {order.status === "CANCELLED" ? (
                  <XCircle className="mx-auto size-4 text-destructive" />
                ) : (
                  <Package className="mx-auto size-4 text-primary" />
                )}
                <span className="mt-1 block font-semibold text-foreground">
                  {order.status === "CANCELLED"
                    ? "Đã hủy đơn"
                    : "Đã xuất kho"}
                </span>
              </div>
              <div className="rounded-lg border border-border bg-card p-2">
                <Truck
                  className={
                    order.status === "CONFIRMED"
                      ? "mx-auto size-4 text-primary"
                      : "mx-auto size-4 text-muted-foreground"
                  }
                />
                <span className="mt-1 block font-semibold text-foreground">
                  Đang giao hàng
                </span>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-border pt-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Người nhận:</span>
                <span className="font-semibold text-foreground">
                  {order.customerName || "Khách hàng"}
                </span>
              </div>
              {order.items?.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span className="truncate text-muted-foreground">
                    {formatNumber(item.quantity)}× {item.productName}
                  </span>
                  <span className="shrink-0 font-mono text-foreground tabular-nums">
                    {formatCurrency(item.subtotal)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-border pt-2 font-semibold">
                <span className="text-foreground">Tổng thanh toán:</span>
                <span className="font-mono text-sm font-extrabold text-primary tabular-nums">
                  {formatCurrency(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
