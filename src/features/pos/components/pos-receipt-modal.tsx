import { CheckCircle, PlusCircle, Printer, Store } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCurrency, formatDate } from "@/utils/format";

import type { PosOrder } from "../types";

export type PosReceiptModalProps = {
  order: PosOrder | null;
  isOpen: boolean;
  onClose: () => void;
  onNewOrder: () => void;
};

const getPaymentMethodLabel = (method: string) => {
  switch (method) {
    case "cash":
      return "Tiền mặt";
    case "qr":
      return "Chuyển khoản QR";
    case "card":
      return "Thẻ thanh toán";
    default:
      return method;
  }
};

export const PosReceiptModal = ({
  order,
  isOpen,
  onClose,
  onNewOrder,
}: PosReceiptModalProps) => {
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md overflow-hidden p-0">
        <DialogHeader className="flex flex-row items-start justify-between gap-3 border-b border-border p-4 no-print">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/12 text-success">
              <CheckCircle className="size-5" aria-hidden="true" />
            </span>
            <div>
              <DialogTitle className="text-base font-bold text-foreground">
                Thanh toán thành công
              </DialogTitle>
              <DialogDescription className="font-mono text-[11px] text-muted-foreground">
                Mã đơn: {order.orderCode}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Printable receipt */}
        <div className="max-h-[70vh] overflow-y-auto bg-muted/40 p-5">
          <div
            id="pos-receipt-print"
            className="space-y-3 rounded-xl border border-border bg-card p-5 font-mono text-xs text-card-foreground shadow-2xs print:border-none print:bg-white print:p-0 print:text-black print:shadow-none"
          >
            <div className="space-y-1 border-b border-dashed border-border pb-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-sm font-bold tracking-wide text-foreground">
                <Store className="size-4 text-primary" aria-hidden="true" />
                <span>WMS SMART RETAIL</span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Kho vận &amp; bán lẻ thông minh
              </p>
              <p className="text-[10px] text-muted-foreground">
                123 Đường Công Nghệ, Q. Tân Bình, TP.HCM
              </p>
              <p className="text-[10px] text-muted-foreground">
                Hotline: 1900 6868 · Thu ngân: {order.cashierName}
              </p>
            </div>

            <div className="space-y-0.5 border-b border-dashed border-border pb-2 text-[11px]">
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Mã hóa đơn:</span>
                <span className="font-bold">{order.orderCode}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Thời gian:</span>
                <span>
                  {formatDate(order.createdAt)}{" "}
                  {order.createdAt.toLocaleTimeString("vi-VN")}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">Hình thức:</span>
                <span className="font-semibold text-primary">
                  {getPaymentMethodLabel(order.paymentMethod)}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-border py-1">
              <div className="grid grid-cols-12 border-b border-border pb-1 text-[10px] font-bold uppercase text-muted-foreground">
                <span className="col-span-6">Tên mặt hàng</span>
                <span className="col-span-2 text-center">SL</span>
                <span className="col-span-4 text-right">Thành tiền</span>
              </div>

              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-center py-0.5 text-xs"
                >
                  <div className="col-span-6 pr-1">
                    <div className="truncate font-semibold">
                      {item.product.name}
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {formatCurrency(item.price)}/{item.unitName}
                    </div>
                  </div>
                  <div className="col-span-2 text-center font-bold tabular-nums">
                    {item.quantity}
                  </div>
                  <div className="col-span-4 text-right font-bold tabular-nums">
                    {formatCurrency(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-1 border-b border-dashed border-border pb-3 pt-1 text-xs">
              <div className="flex justify-between text-muted-foreground">
                <span>Tạm tính:</span>
                <span className="tabular-nums">
                  {formatCurrency(order.subtotal)}
                </span>
              </div>

              {order.discountAmount > 0 && (
                <div className="flex justify-between text-success">
                  <span>Chiết khấu:</span>
                  <span className="tabular-nums">
                    -{formatCurrency(order.discountAmount)}
                  </span>
                </div>
              )}

              {order.taxAmount > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>Thuế VAT ({order.taxRate}%):</span>
                  <span className="tabular-nums">
                    +{formatCurrency(order.taxAmount)}
                  </span>
                </div>
              )}

              <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold text-foreground">
                <span>Tổng thanh toán:</span>
                <span className="text-base tabular-nums text-primary">
                  {formatCurrency(order.total)}
                </span>
              </div>

              {order.paymentMethod === "cash" && (
                <>
                  <div className="flex justify-between pt-1 text-[11px] text-muted-foreground">
                    <span>Khách đưa:</span>
                    <span className="tabular-nums">
                      {formatCurrency(order.customerMoney)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs font-semibold text-foreground">
                    <span>Tiền thối lại:</span>
                    <span className="tabular-nums text-success">
                      {formatCurrency(order.changeMoney)}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="space-y-1 pt-2 text-center text-[11px] text-muted-foreground">
              <p className="font-medium text-foreground">
                Cảm ơn quý khách và hẹn gặp lại!
              </p>
              <p className="text-[9px]">
                Quý khách vui lòng kiểm tra hóa đơn trước khi rời quầy.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-card p-4 no-print">
          <Button
            variant="outline"
            size="sm"
            onClick={onNewOrder}
            className="gap-1.5"
          >
            <PlusCircle className="size-3.5" />
            Đơn hàng mới
          </Button>
          <Button size="sm" onClick={handlePrint} className="gap-1.5">
            <Printer className="size-3.5" />
            In hóa đơn (K80)
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
