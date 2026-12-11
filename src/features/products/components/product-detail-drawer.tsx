import { Barcode, Eye, Layers, Package, Tag } from "lucide-react";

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
import type { Product } from "@/types/api";
import { formatCurrency, formatDateTime } from "@/utils/format";

export const ProductDetailDrawer = ({ product }: { product: Product }) => {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Xem chi tiết sản phẩm ${product.name}`}
          title="Xem chi tiết"
        >
          <Eye className="size-3.5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[620px]">
        <DrawerHeader className="border-b border-border px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            <Badge variant="info" className="font-mono">
              {product.sku}
            </Badge>
            {product.categories?.map((cat) => (
              <Badge key={cat.id} variant="neutral">
                {cat.name}
              </Badge>
            ))}
          </div>
          <DrawerTitle className="mt-1 font-display text-lg font-bold">
            {product.name}
          </DrawerTitle>
          <DrawerDescription>
            Cập nhật lần cuối: {formatDateTime(product.updatedAt || product.createdAt)}
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Hình ảnh & Mô tả */}
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Package className="size-8 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-1.5 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Mô tả hàng hóa
              </p>
              <p className="text-foreground leading-relaxed">
                {product.description || "Không có mô tả chi tiết."}
              </p>
            </div>
          </div>

          {/* Bảng Đơn vị quy đổi */}
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Layers className="size-4 text-primary" aria-hidden="true" />
              <h3 className="font-display text-sm font-bold text-foreground">
                Bảng đơn vị tính & Giá bán ({product.productUnits?.length ?? 0})
              </h3>
            </div>

            {product.productUnits && product.productUnits.length > 0 ? (
              <div className="overflow-hidden rounded-xl border border-border">
                <table className="w-full text-xs">
                  <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Đơn vị</th>
                      <th className="px-3 py-2.5 font-semibold">Mã SKU / Vạch</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Quy đổi</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Giá bán</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {product.productUnits.map((pu, idx) => (
                      <tr key={idx} className="bg-card">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-foreground">
                              {pu.unit?.name}
                            </span>
                            {pu.isBaseUnit && (
                              <Badge variant="success" className="text-[10px] px-1.5 py-0">
                                Cơ sở
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-muted-foreground">
                          <div>{pu.sku || "—"}</div>
                          {pu.barcode && (
                            <div className="flex items-center gap-1 text-[11px]">
                              <Barcode className="size-3" /> {pu.barcode}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          ×{pu.exchangeValue}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-foreground tabular-nums">
                          {formatCurrency(pu.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Chưa khai báo quy cách đơn vị tính.
              </p>
            )}
          </div>

          {/* Thông số kỹ thuật */}
          {product.specs && product.specs.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Tag className="size-4 text-primary" aria-hidden="true" />
                <h3 className="font-display text-sm font-bold text-foreground">
                  Thông số nổi bật
                </h3>
              </div>
              <dl className="grid gap-2 sm:grid-cols-2">
                {product.specs.map((spec, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs"
                  >
                    <dt className="text-muted-foreground">{spec.label}</dt>
                    <dd className="mt-0.5 font-semibold text-foreground">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>

        <DrawerFooter className="border-t border-border bg-muted/30 px-6 py-3.5">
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
