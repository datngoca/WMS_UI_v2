import { ShoppingCart } from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import type { OrderStatus } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency, formatDateTime } from "@/utils/format";

import { orderStatusMeta, useOrders } from "../api/orders-api";
import {
  CancelOrderDialog,
  CreateOrderDrawer,
  OrderDetailDrawer,
} from "./order-drawers";

export const OrdersList = () => {
  const [searchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);
  const [keyword, setKeyword] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | OrderStatus>(
    "ALL",
  );

  const ordersQuery = useOrders({ page, size: 10 });

  const orders = React.useMemo(
    () => ordersQuery.data?.data ?? [],
    [ordersQuery.data],
  );
  const meta = ordersQuery.data?.meta;

  const filteredOrders = React.useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== "ALL" && ord.status !== statusFilter) return false;
      if (!q) return true;
      return (
        ord.orderCode.toLowerCase().includes(q) ||
        ord.customerName?.toLowerCase().includes(q) ||
        ord.customerPhone?.toLowerCase().includes(q)
      );
    });
  }, [orders, keyword, statusFilter]);

  if (ordersQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách đơn hàng"
        onRetry={() => ordersQuery.refetch()}
        isRetrying={ordersQuery.isFetching}
      />
    );
  }

  const isFiltered = Boolean(keyword || statusFilter !== "ALL");

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm theo mã đơn ORD-*, tên khách hoặc SĐT..."
          ariaLabel="Tìm kiếm đơn hàng"
        />

        <div
          role="tablist"
          aria-label="Lọc theo trạng thái đơn hàng"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card p-1"
        >
          {(
            [
              { id: "ALL", label: "Tất cả" },
              { id: "CONFIRMED", label: "Đã xác nhận" },
              { id: "PENDING", label: "Chờ xử lý" },
              { id: "CANCELLED", label: "Đã hủy" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === t.id}
              onClick={() => setStatusFilter(t.id)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                statusFilter === t.id
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <Table
        isLoading={ordersQuery.isLoading}
        data={filteredOrders}
        emptyState={{
          icon: ShoppingCart,
          title: isFiltered
            ? "Không tìm thấy đơn hàng khớp bộ lọc"
            : "Chưa phát sinh đơn xuất bán nào",
          description: isFiltered
            ? "Thử xóa từ khóa tìm kiếm hoặc chọn trạng thái đơn hàng khác."
            : "Tạo đơn bán hàng để xuất kho tự động và lưu chứng từ lịch sử doanh thu.",
          isFiltered,
          onResetFilter: () => {
            setKeyword("");
            setStatusFilter("ALL");
          },
          action: !isFiltered ? <CreateOrderDrawer /> : undefined,
        }}
        columns={[
          {
            title: "Mã đơn hàng",
            field: "orderCode",
            Cell({ entry }) {
              return (
                <div>
                  <span className="font-mono text-xs font-bold text-foreground">
                    {entry.orderCode}
                  </span>
                  <p className="font-mono text-[11px] text-muted-foreground">
                    {formatDateTime(entry.createdAt)}
                  </p>
                </div>
              );
            },
          },
          {
            title: "Khách hàng",
            field: "customerName",
            Cell({ entry }) {
              return (
                <div>
                  <p className="font-medium text-foreground">
                    {entry.customerName || "Khách lẻ"}
                  </p>
                  {entry.customerPhone && (
                    <p className="font-mono text-xs text-muted-foreground">
                      {entry.customerPhone}
                    </p>
                  )}
                </div>
              );
            },
          },
          {
            title: "Mặt hàng",
            field: "items",
            Cell({ entry }) {
              return (
                <Badge variant="neutral" className="font-mono">
                  {entry.items?.length ?? 0} SP
                </Badge>
              );
            },
          },
          {
            title: "Tổng tiền",
            field: "totalAmount",
            className: "text-right",
            Cell({ entry }) {
              return (
                <span
                  className={cn(
                    "font-mono font-bold tabular-nums",
                    entry.status === "CANCELLED"
                      ? "text-muted-foreground line-through"
                      : "text-foreground",
                  )}
                >
                  {formatCurrency(entry.totalAmount)}
                </span>
              );
            },
          },
          {
            title: "Trạng thái",
            field: "status",
            Cell({ entry }) {
              const st = orderStatusMeta[entry.status];
              return <Badge variant={st.variant}>{st.label}</Badge>;
            },
          },
          {
            title: "Thao tác",
            field: "id",
            className: "w-44 text-right",
            Cell({ entry }) {
              return (
                <div className="flex items-center justify-end gap-1.5">
                  <OrderDetailDrawer order={entry} />
                  <CancelOrderDialog order={entry} />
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
                rootUrl: paths.app.order.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
