import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Coins,
  FolderTree,
  Package,
  ShoppingCart,
  TableProperties,
  UsersRound,
  Warehouse,
} from "lucide-react";
import * as React from "react";
import { useNavigate } from "react-router-dom";

import { ContentLayout } from "@/components/layouts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { CardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { paths } from "@/config/paths";
import { useCategories } from "@/features/categories/api/get-categories";
import { useCustomers } from "@/features/customers/api/customers-api";
import { useInventories } from "@/features/inventory/api/get-inventories";
import { StockMovementDrawer } from "@/features/inventory/components/stock-movement-drawer";
import {
  orderStatusMeta,
  useOrders,
} from "@/features/orders/api/orders-api";
import {
  CreateOrderDrawer,
  OrderDetailDrawer,
} from "@/features/orders/components/order-drawers";
import { useProducts } from "@/features/products/api/get-products";
import { cn } from "@/utils/cn";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
} from "@/utils/format";

const DashboardRoute = () => {
  const navigate = useNavigate();
  const [showRevenueTable, setShowRevenueTable] = React.useState(false);

  // Dashboard tổng hợp số liệu trên toàn bộ danh sách, không chỉ trang đầu.
  const STATS_PAGE_SIZE = 1000;
  const productsQuery = useProducts({ page: 1, size: STATS_PAGE_SIZE });
  const inventoriesQuery = useInventories({ page: 1, size: STATS_PAGE_SIZE });
  const ordersQuery = useOrders({ page: 1, size: STATS_PAGE_SIZE });
  const customersQuery = useCustomers({ page: 1, size: 1 });
  const categoriesQuery = useCategories({});

  const isLoading =
    productsQuery.isLoading ||
    inventoriesQuery.isLoading ||
    ordersQuery.isLoading;

  const isError =
    productsQuery.isError &&
    inventoriesQuery.isError &&
    ordersQuery.isError;

  const orders = React.useMemo(
    () => ordersQuery.data?.data ?? [],
    [ordersQuery.data],
  );
  const inventories = React.useMemo(
    () => inventoriesQuery.data?.data ?? [],
    [inventoriesQuery.data],
  );
  const products = productsQuery.data?.data ?? [];

  const totalProducts = productsQuery.data?.meta?.total ?? products.length;
  const totalOrders = ordersQuery.data?.meta?.total ?? orders.length;
  const totalCustomers =
    customersQuery.data?.meta?.total ??
    customersQuery.data?.data?.length ??
    0;
  const rootCategoriesCount = categoriesQuery.data?.data?.length ?? 0;

  const { validRevenue, confirmedCount, cancelledCount } = React.useMemo(() => {
    let rev = 0;
    let conf = 0;
    let canc = 0;
    for (const o of orders) {
      if (o.status === "CANCELLED") {
        canc += 1;
      } else {
        conf += 1;
        rev += Number(o.totalAmount) || 0;
      }
    }
    return { validRevenue: rev, confirmedCount: conf, cancelledCount: canc };
  }, [orders]);

  const { lowStockItems, totalStockUnits, topStockItems } = React.useMemo(() => {
    const low = inventories
      .filter((inv) => inv.quantity <= 10)
      .sort((a, b) => a.quantity - b.quantity);
    const totalUnits = inventories.reduce((acc, i) => acc + i.quantity, 0);
    const top = [...inventories]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
    return {
      lowStockItems: low,
      totalStockUnits: totalUnits,
      topStockItems: top,
    };
  }, [inventories]);

  // Tổng hợp doanh thu 7 ngày gần nhất cho biểu đồ
  const last7DaysSeries = React.useMemo(() => {
    const days: { key: string; label: string; revenue: number; count: number }[] =
      [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const isoDay = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, "0")}/${String(
        d.getMonth() + 1,
      ).padStart(2, "0")}`;
      days.push({ key: isoDay, label, revenue: 0, count: 0 });
    }

    for (const ord of orders) {
      if (ord.status === "CANCELLED" || !ord.createdAt) continue;
      const dayKey = new Date(ord.createdAt).toISOString().slice(0, 10);
      const bucket = days.find((d) => d.key === dayKey);
      if (bucket) {
        bucket.revenue += Number(ord.totalAmount) || 0;
        bucket.count += 1;
      }
    }
    return days;
  }, [orders]);

  const maxDailyRevenue = Math.max(
    1,
    ...last7DaysSeries.map((d) => d.revenue),
  );
  const maxTopStock = Math.max(1, ...topStockItems.map((i) => i.quantity));

  if (isError) {
    return (
      <ContentLayout
        title="Bảng điều khiển tổng quan"
        description="Trung tâm theo dõi chỉ số vận hành kho, doanh thu xuất bán và cảnh báo tồn kho"
      >
        <ErrorState
          title="Không thể kết nối dữ liệu tổng quan"
          onRetry={() => {
            productsQuery.refetch();
            inventoriesQuery.refetch();
            ordersQuery.refetch();
          }}
        />
      </ContentLayout>
    );
  }

  return (
    <ContentLayout
      title="Bảng điều khiển tổng quan"
      description="Theo dõi tức thời doanh thu đơn hàng, định mức tồn kho và các cảnh báo cần xử lý"
      actions={
        <>
          <StockMovementDrawer mode="inbound" />
          <CreateOrderDrawer />
        </>
      }
    >
      <div className="space-y-6">
        {/* Hàng 1: 4 Thẻ KPI */}
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
            <CardSkeleton />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Doanh thu xuất bán"
              value={formatCurrency(validRevenue)}
              hint={`${confirmedCount} đơn hợp lệ • ${cancelledCount} đơn đã hủy`}
              icon={Coins}
              tone="primary"
            />
            <StatCard
              label="Tổng đơn hàng"
              value={formatNumber(totalOrders)}
              hint={`${formatNumber(totalCustomers)} khách hàng trong danh bạ`}
              icon={ShoppingCart}
              tone="info"
            />
            <StatCard
              label="Tổng tồn kho thực tế"
              value={formatNumber(totalStockUnits)}
              hint={`${formatNumber(totalProducts)} mã SKU • ${rootCategoriesCount} nhóm gốc`}
              icon={Warehouse}
              tone="default"
            />
            <StatCard
              label="Cảnh báo tồn kho thấp"
              value={formatNumber(lowStockItems.length)}
              hint={
                lowStockItems.length > 0
                  ? "Mã SKU chạm ngưỡng ≤ 10 cần nhập thêm"
                  : "Toàn bộ mặt hàng đều đủ định mức"
              }
              icon={AlertTriangle}
              tone={lowStockItems.length > 0 ? "warning" : "primary"}
            />
          </div>
        )}

        {/* Hàng 2: Bento Analytics (7 cột Biểu đồ Doanh thu + 5 cột Phân bổ Tồn kho) */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Biểu đồ Doanh thu 7 ngày */}
          <section
            aria-label="Biểu đồ doanh thu 7 ngày gần nhất"
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-2xs lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Xu hướng doanh thu 7 ngày gần nhất
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tổng hợp từ các đơn xuất bán hợp lệ (không tính đơn hủy)
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setShowRevenueTable((prev) => !prev)}
                icon={
                  showRevenueTable ? (
                    <BarChart3 className="size-3.5" />
                  ) : (
                    <TableProperties className="size-3.5" />
                  )
                }
              >
                {showRevenueTable ? "Xem biểu đồ" : "Xem bảng số liệu"}
              </Button>
            </div>

            {isLoading ? (
              <div className="py-8">
                <Skeleton className="h-44 w-full" />
              </div>
            ) : showRevenueTable ? (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Ngày</th>
                      <th className="px-3 py-2 font-semibold text-right">Số đơn</th>
                      <th className="px-3 py-2 font-semibold text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {last7DaysSeries.map((row) => (
                      <tr key={row.key}>
                        <td className="px-3 py-2 font-mono">{formatDate(row.key)}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {row.count}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-foreground tabular-nums">
                          {formatCurrency(row.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="mt-5">
                <div className="grid h-48 grid-cols-7 items-end gap-2.5 sm:gap-4 pt-6">
                  {last7DaysSeries.map((day) => {
                    const heightPct =
                      day.revenue === 0
                        ? 4
                        : Math.max(
                            12,
                            Math.round((day.revenue / maxDailyRevenue) * 100),
                          );
                    return (
                      <div
                        key={day.key}
                        className="group flex h-full flex-col items-center justify-end gap-2"
                      >
                        <span className="font-mono text-[10px] text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 tabular-nums text-center">
                          {day.revenue > 0
                            ? `${Math.round(day.revenue / 1000)}k`
                            : "0"}
                        </span>
                        <div className="flex w-full flex-1 items-end justify-center">
                          <div
                            title={`${day.label}: ${formatCurrency(day.revenue)} (${day.count} đơn)`}
                            className={cn(
                              "w-full max-w-10 rounded-t-md transition-all duration-200",
                              day.revenue > 0
                                ? "bg-primary hover:bg-primary/85"
                                : "bg-muted",
                            )}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-medium text-muted-foreground tabular-nums">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Top Tồn kho theo SKU */}
          <section
            aria-label="Phân bổ tồn kho hàng đầu"
            className="flex flex-col justify-between rounded-xl border border-border bg-card p-5 shadow-2xs lg:col-span-5"
          >
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Tỷ trọng tồn kho cao nhất
                </h2>
                <p className="text-xs text-muted-foreground">
                  5 mặt hàng chiếm số lượng lưu kho lớn nhất hiện tại
                </p>
              </div>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => navigate(paths.app.inventory.getHref())}
              >
                Chi tiết <ArrowUpRight className="ml-0.5 size-3.5" />
              </Button>
            </div>

            <div className="my-auto py-4">
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ) : topStockItems.length === 0 ? (
                <div className="py-8 text-center">
                  <Package className="mx-auto size-7 text-muted-foreground" />
                  <p className="mt-2 text-xs text-muted-foreground">
                    Chưa có dữ liệu tồn kho.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {topStockItems.map((item) => {
                    const widthPct = Math.max(
                      8,
                      Math.round((item.quantity / maxTopStock) * 100),
                    );
                    return (
                      <div key={item.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span
                            className="truncate font-medium text-foreground"
                            title={item.productName}
                          >
                            {item.productName}
                          </span>
                          <span className="shrink-0 font-mono font-bold text-foreground tabular-nums">
                            {formatNumber(item.quantity)}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
              <button
                type="button"
                onClick={() => navigate(paths.app.product.getHref())}
                className="cursor-pointer rounded-lg border border-border bg-muted/30 p-2 text-xs transition-colors hover:border-primary/40"
              >
                <Package className="mx-auto size-4 text-primary" />
                <span className="mt-1 block font-medium text-foreground">
                  Sản phẩm
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate(paths.app.category.getHref())}
                className="cursor-pointer rounded-lg border border-border bg-muted/30 p-2 text-xs transition-colors hover:border-primary/40"
              >
                <FolderTree className="mx-auto size-4 text-primary" />
                <span className="mt-1 block font-medium text-foreground">
                  Danh mục
                </span>
              </button>
              <button
                type="button"
                onClick={() => navigate(paths.app.customer.getHref())}
                className="cursor-pointer rounded-lg border border-border bg-muted/30 p-2 text-xs transition-colors hover:border-primary/40"
              >
                <UsersRound className="mx-auto size-4 text-primary" />
                <span className="mt-1 block font-medium text-foreground">
                  Khách hàng
                </span>
              </button>
            </div>
          </section>
        </div>

        {/* Hàng 3: Cảnh báo nhập kho gấp (5 cột) + Đơn hàng mới nhất (7 cột) */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Cảnh báo tồn kho thấp */}
          <section
            aria-label="Danh sách mặt hàng sắp hết tồn kho"
            className="rounded-xl border border-border bg-card p-5 shadow-2xs lg:col-span-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Cần nhập bổ sung ({lowStockItems.length})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Các mã hàng có tồn kho &le; 10 đơn vị
                </p>
              </div>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => navigate(paths.app.inventory.getHref())}
              >
                Tồn kho <ArrowUpRight className="ml-0.5 size-3.5" />
              </Button>
            </div>

            {isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : lowStockItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="size-8 text-success" />
                <p className="mt-2 text-sm font-semibold text-foreground">
                  Không có cảnh báo tồn kho
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Tất cả mặt hàng trong kho đều trên mức an toàn.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {lowStockItems.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p
                        className="truncate text-sm font-semibold text-foreground"
                        title={item.productName}
                      >
                        {item.productName}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">
                          {item.productSku}
                        </span>
                        <Badge
                          variant={
                            item.quantity === 0 ? "destructive" : "warning"
                          }
                          className="font-mono"
                        >
                          Còn {item.quantity}
                        </Badge>
                      </div>
                    </div>
                    <StockMovementDrawer
                      mode="inbound"
                      compact
                      defaultProductId={item.productId}
                    />
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Đơn hàng gần đây */}
          <section
            aria-label="Đơn hàng xuất bán mới nhất"
            className="rounded-xl border border-border bg-card p-5 shadow-2xs lg:col-span-7 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h2 className="font-display text-base font-bold text-foreground">
                  Đơn xuất bán gần đây
                </h2>
                <p className="text-xs text-muted-foreground">
                  5 giao dịch bán hàng mới nhất trên hệ thống
                </p>
              </div>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={() => navigate(paths.app.order.getHref())}
              >
                Xem tất cả <ArrowUpRight className="ml-0.5 size-3.5" />
              </Button>
            </div>

            {isLoading ? (
              <div className="space-y-2.5">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : orders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <ShoppingCart className="size-8 text-muted-foreground" />
                <p className="mt-2 text-sm font-semibold text-foreground">
                  Chưa có đơn hàng nào
                </p>
                <p className="mt-0.5 mb-3 text-xs text-muted-foreground">
                  Bấm "Tạo đơn bán hàng" để phát sinh giao dịch đầu tiên.
                </p>
                <CreateOrderDrawer />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold">Mã đơn</th>
                      <th className="px-3 py-2.5 font-semibold">Khách hàng</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Tổng tiền</th>
                      <th className="px-3 py-2.5 font-semibold">Trạng thái</th>
                      <th className="px-3 py-2.5 font-semibold text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.slice(0, 5).map((ord) => {
                      const st = orderStatusMeta[ord.status];
                      return (
                        <tr key={ord.id} className="hover:bg-muted/30">
                          <td className="px-3 py-2.5">
                            <span className="font-mono font-bold text-foreground">
                              {ord.orderCode}
                            </span>
                            <p className="font-mono text-[10px] text-muted-foreground">
                              {formatDateTime(ord.createdAt)}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 font-medium text-foreground">
                            {ord.customerName || "Khách lẻ"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-foreground tabular-nums">
                            {formatCurrency(ord.totalAmount)}
                          </td>
                          <td className="px-3 py-2.5">
                            <Badge variant={st.variant}>{st.label}</Badge>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <OrderDetailDrawer order={ord} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </ContentLayout>
  );
};

export default DashboardRoute;
