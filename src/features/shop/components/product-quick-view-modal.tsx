import {
  Barcode,
  CheckCircle2,
  Layers,
  Minus,
  Package,
  Plus,
  ShieldAlert,
  ShoppingCart,
  Tag,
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
import { useNotifications } from "@/components/ui/notifications";
import { useCurrentUser } from "@/features/auth/api/login";
import type { Product, ProductUnit } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency, formatNumber } from "@/utils/format";

import { useShopCartStore } from "../store/shop-cart-store";

type ProductQuickViewModalProps = {
  product: Product | null;
  availableStock: number;
  onClose: () => void;
};

export const ProductQuickViewModal = ({
  product,
  availableStock,
  onClose,
}: ProductQuickViewModalProps) => {
  const { addNotification } = useNotifications();
  const addItem = useShopCartStore((s) => s.addItem);
  const meQuery = useCurrentUser();
  const isAdmin = Boolean(
    meQuery.data?.data?.roles?.some((r) => r.name === "ROLE_ADMIN"),
  );

  const units = React.useMemo(() => product?.productUnits ?? [], [product]);
  const defaultUnit = React.useMemo(
    () => units.find((u) => u.isBaseUnit) ?? units[0],
    [units],
  );

  const [selectedUnitId, setSelectedUnitId] = React.useState<number | null>(
    () => defaultUnit?.unit?.id ?? null,
  );
  const [quantity, setQuantity] = React.useState(1);

  if (!product) return null;

  const activeUnit: ProductUnit | undefined =
    units.find((u) => u.unit?.id === selectedUnitId) ?? defaultUnit;

  const displayImage = activeUnit?.imageUrl || product.imageUrl;
  const price = Number(activeUnit?.price ?? 0);
  const isOutOfStock = availableStock <= 0;

  const handleAdd = () => {
    if (isAdmin) {
      addNotification({
        type: "warning",
        title: "Không được phép mua hàng",
        message: "Tài khoản Quản trị viên không được phép đặt mua hàng.",
      });
      return;
    }
    if (isOutOfStock) return;
    addItem(product, activeUnit, quantity);
    addNotification({
      type: "success",
      title: "Đã thêm vào giỏ hàng",
      message: `${quantity} × ${product.name} (${activeUnit?.unit?.name ?? "ĐVT"})`,
    });
    onClose();
  };

  return (
    <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto p-0 sm:max-w-[740px]">
        <div className="grid sm:grid-cols-12">
          {/* Cột ảnh sản phẩm */}
          <div className="relative flex items-center justify-center bg-muted/40 p-6 sm:col-span-5 sm:border-r sm:border-border">
            <div className="aspect-square w-full max-w-[260px] overflow-hidden rounded-2xl border border-border bg-card flex items-center justify-center shadow-2xs">
              {displayImage ? (
                <img
                  src={displayImage}
                  alt={product.name}
                  className="size-full object-cover"
                />
              ) : (
                <Package className="size-14 text-muted-foreground/60" />
              )}
            </div>

            <div className="absolute left-4 top-4">
              {isOutOfStock ? (
                <Badge variant="destructive">Tạm hết hàng</Badge>
              ) : availableStock <= 10 ? (
                <Badge variant="warning" className="font-mono">
                  Chỉ còn {formatNumber(availableStock)}
                </Badge>
              ) : (
                <Badge variant="success" className="font-mono">
                  <CheckCircle2 className="size-3" /> Sẵn kho:{" "}
                  {formatNumber(availableStock)}
                </Badge>
              )}
            </div>
          </div>

          {/* Cột thông tin & chọn mua */}
          <div className="flex flex-col justify-between p-6 sm:col-span-7 space-y-5">
            <div className="space-y-4">
              <DialogHeader className="text-left space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {product.categories?.map((c) => (
                    <Badge key={c.id} variant="neutral">
                      {c.name}
                    </Badge>
                  ))}
                  <Badge variant="outline" className="font-mono text-[11px]">
                    {activeUnit?.sku || product.sku}
                  </Badge>
                </div>
                <DialogTitle className="font-display text-xl font-bold leading-snug text-foreground">
                  {product.name}
                </DialogTitle>
                <DialogDescription className="text-xs leading-relaxed">
                  {product.description ||
                    "Sản phẩm chính hãng phân phối trực tiếp từ hệ thống kho WMS."}
                </DialogDescription>
              </DialogHeader>

              {/* Giá bán */}
              <div className="flex items-baseline justify-between rounded-xl border border-primary/20 bg-primary/8 px-4 py-3">
                <div>
                  <span className="font-mono text-2xl font-extrabold text-primary tabular-nums">
                    {formatCurrency(price)}
                  </span>
                  {activeUnit?.unit?.name && (
                    <span className="ml-1.5 text-xs font-medium text-muted-foreground">
                      / {activeUnit.unit.name}
                    </span>
                  )}
                </div>
                {activeUnit?.barcode && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                    <Barcode className="size-3.5" />
                    {activeUnit.barcode}
                  </span>
                )}
              </div>

              {/* Chọn quy cách đơn vị */}
              {units.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Layers className="size-3.5 text-primary" />
                    <span>Chọn quy cách đóng gói</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {units.map((u) => {
                      const isSelected = u.unit?.id === activeUnit?.unit?.id;
                      return (
                        <button
                          key={u.unit?.id}
                          type="button"
                          onClick={() => setSelectedUnitId(u.unit?.id ?? null)}
                          className={cn(
                            "cursor-pointer rounded-lg border px-3 py-2 text-left text-xs transition-all",
                            isSelected
                              ? "border-primary bg-primary/12 text-foreground ring-1 ring-primary/30"
                              : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                          )}
                        >
                          <span className="block font-semibold text-foreground">
                            {u.unit?.name}
                          </span>
                          <span className="font-mono text-[11px] text-primary tabular-nums">
                            {formatCurrency(u.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Thông số nổi bật */}
              {product.specs && product.specs.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Tag className="size-3.5 text-primary" />
                    <span>Thông số sản phẩm</span>
                  </div>
                  <dl className="grid grid-cols-2 gap-2">
                    {product.specs.map((spec, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg border border-border bg-muted/30 px-2.5 py-1.5 text-xs"
                      >
                        <dt className="text-[11px] text-muted-foreground">
                          {spec.label}
                        </dt>
                        <dd className="font-semibold text-foreground">
                          {spec.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>

            {/* Chọn số lượng & CTA */}
            {isAdmin ? (
              <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs font-medium text-amber-700 dark:text-amber-300">
                <ShieldAlert className="size-4 shrink-0" />
                <span>
                  Tài khoản Quản trị viên chỉ xem trước sản phẩm và không được phép mua hàng.
                </span>
              </div>
            ) : (
            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
              <div className="inline-flex items-center rounded-lg border border-input bg-card">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1 || isOutOfStock}
                  aria-label="Giảm số lượng"
                  className="flex size-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-12 text-center font-mono text-sm font-bold tabular-nums text-foreground">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      availableStock > 0
                        ? Math.min(availableStock, q + 1)
                        : q + 1,
                    )
                  }
                  disabled={isOutOfStock || quantity >= availableStock}
                  aria-label="Tăng số lượng"
                  className="flex size-10 cursor-pointer items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>

              <Button
                type="button"
                className="h-10 flex-1 font-semibold"
                disabled={isOutOfStock}
                onClick={handleAdd}
                icon={<ShoppingCart className="size-4" />}
              >
                {isOutOfStock
                  ? "Hết hàng"
                  : `Thêm vào giỏ • ${formatCurrency(price * quantity)}`}
              </Button>
            </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
