import {
  AlertTriangle,
  Boxes,
  CheckCircle2,
  Package,
  PackageX,
} from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { StatCard } from "@/components/ui/stat-card";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { cn } from "@/utils/cn";
import { formatDateTime, formatNumber } from "@/utils/format";

import { useInventories } from "../api/get-inventories";
import { StockMovementDrawer } from "./stock-movement-drawer";

type StockFilter = "all" | "healthy" | "low" | "out";

export const InventoryView = () => {
  const [searchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);

  const [keyword, setKeyword] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<StockFilter>("all");

  const inventoriesQuery = useInventories({ page, size: 12 });

  const items = React.useMemo(
    () => inventoriesQuery.data?.data ?? [],
    [inventoriesQuery.data],
  );
  const meta = inventoriesQuery.data?.meta;

  const stats = React.useMemo(() => {
    let totalQty = 0;
    let healthy = 0;
    let low = 0;
    let out = 0;
    for (const item of items) {
      totalQty += item.quantity;
      if (item.quantity === 0) out += 1;
      else if (item.quantity <= 10) low += 1;
      else healthy += 1;
    }
    return { totalQty, healthy, low, out };
  }, [items]);

  const filteredItems = React.useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter === "healthy" && item.quantity <= 10) return false;
      if (
        statusFilter === "low" &&
        (item.quantity === 0 || item.quantity > 10)
      )
        return false;
      if (statusFilter === "out" && item.quantity !== 0) return false;

      if (!q) return true;
      return (
        item.productName?.toLowerCase().includes(q) ||
        item.productSku?.toLowerCase().includes(q)
      );
    });
  }, [items, keyword, statusFilter]);

  if (inventoriesQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải dữ liệu tồn kho"
        onRetry={() => inventoriesQuery.refetch()}
        isRetrying={inventoriesQuery.isFetching}
      />
    );
  }

  const isFiltered = Boolean(keyword || statusFilter !== "all");

  const filterTabs: { id: StockFilter; label: string; count: number }[] = [
    { id: "all", label: "Tất cả", count: items.length },
    { id: "healthy", label: "Sẵn hàng (>10)", count: stats.healthy },
    { id: "low", label: "Sắp hết (1–10)", count: stats.low },
    { id: "out", label: "Hết hàng (0)", count: stats.out },
  ];

  return (
    <div className="space-y-5">
      {/* KPI Telemetry Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tổng đơn vị tồn (trang này)"
          value={formatNumber(stats.totalQty)}
          hint={`${meta?.total ?? items.length} mã SKU đã ghi nhận tồn kho`}
          icon={Boxes}
          tone="primary"
        />
        <StatCard
          label="Tồn kho ổn định"
          value={formatNumber(stats.healthy)}
          hint="Số lượng trên ngưỡng 10 đơn vị"
          icon={CheckCircle2}
          tone="default"
        />
        <StatCard
          label="Sắp hết hàng"
          value={formatNumber(stats.low)}
          hint="Chạm ngưỡng cảnh báo (1 – 10)"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Đã hết hàng"
          value={formatNumber(stats.out)}
          hint="Cần tạo phiếu nhập kho bổ sung"
          icon={PackageX}
          tone="danger"
        />
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
          ariaLabel="Tìm kiếm tồn kho"
        />

        <div
          role="tablist"
          aria-label="Lọc theo mức độ tồn kho"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1"
        >
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {tab.label}{" "}
                <span className="ml-1 font-mono text-[11px] opacity-85">
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inventory Table */}
      <Table
        isLoading={inventoriesQuery.isLoading}
        data={filteredItems}
        emptyState={{
          icon: Boxes,
          title: isFiltered
            ? "Không có mặt hàng khớp bộ lọc"
            : "Kho chưa có dữ liệu tồn",
          description: isFiltered
            ? "Hãy thử chọn trạng thái tồn kho khác hoặc xóa từ khóa tìm kiếm."
            : "Tạo phiếu nhập kho đầu tiên cho sản phẩm để bắt đầu theo dõi số lượng tồn.",
          isFiltered,
          onResetFilter: () => {
            setKeyword("");
            setStatusFilter("all");
          },
          action: !isFiltered ? (
            <StockMovementDrawer mode="inbound" />
          ) : undefined,
        }}
        columns={[
          {
            title: "Sản phẩm & Mã SKU",
            field: "productName",
            Cell({ entry }) {
              return (
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                    {entry.productImageUrl ? (
                      <img
                        src={entry.productImageUrl}
                        alt={entry.productName}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="size-4.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="truncate font-semibold text-foreground"
                      title={entry.productName}
                    >
                      {entry.productName}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {entry.productSku}
                    </p>
                  </div>
                </div>
              );
            },
          },
          {
            title: "Số lượng tồn",
            field: "quantity",
            Cell({ entry }) {
              const pct = Math.min(100, Math.round((entry.quantity / 100) * 100));
              return (
                <div className="w-36 space-y-1.5">
                  <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                    {formatNumber(entry.quantity)}
                  </span>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        entry.quantity === 0
                          ? "bg-destructive"
                          : entry.quantity <= 10
                            ? "bg-warning"
                            : "bg-primary",
                      )}
                      style={{ width: `${entry.quantity === 0 ? 4 : Math.max(10, pct)}%` }}
                    />
                  </div>
                </div>
              );
            },
          },
          {
            title: "Tình trạng",
            field: "id",
            Cell({ entry }) {
              if (entry.quantity === 0) {
                return <Badge variant="destructive">Hết hàng</Badge>;
              }
              if (entry.quantity <= 10) {
                return <Badge variant="warning">Sắp hết</Badge>;
              }
              return <Badge variant="neutral">Ổn định</Badge>;
            },
          },
          {
            title: "Cập nhật cuối",
            field: "updatedAt",
            Cell({ entry }) {
              return (
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(entry.updatedAt)}
                </span>
              );
            },
          },
          {
            title: "Điều chỉnh nhanh",
            field: "productId",
            className: "w-44 text-right",
            Cell({ entry }) {
              return (
                <div className="flex items-center justify-end gap-1.5">
                  <StockMovementDrawer
                    mode="inbound"
                    compact
                    defaultProductId={entry.productId}
                  />
                  <StockMovementDrawer
                    mode="outbound"
                    compact
                    defaultProductId={entry.productId}
                  />
                </div>
              );
            },
          },
        ]}
        pagination={
          meta && !isFiltered
            ? {
                totalPages: Math.ceil(meta.total / meta.size),
                currentPage: meta.page,
                rootUrl: paths.app.inventory.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
