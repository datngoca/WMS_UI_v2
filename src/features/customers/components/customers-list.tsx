import { Mail, MapPin, Phone, UsersRound } from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { formatCurrency } from "@/utils/format";

import { useCustomers } from "../api/customers-api";
import {
  CreateCustomer,
  CustomerOrdersDrawer,
  DeleteCustomer,
  UpdateCustomer,
} from "./customer-drawers";

export const CustomersList = () => {
  const [searchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);
  const [keyword, setKeyword] = React.useState("");

  const customersQuery = useCustomers({ page, size: 10, keyword });

  if (customersQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải danh bạ khách hàng"
        onRetry={() => customersQuery.refetch()}
        isRetrying={customersQuery.isFetching}
      />
    );
  }

  const customers = customersQuery.data?.data ?? [];
  const meta = customersQuery.data?.meta;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm theo mã KH, tên, SĐT hoặc email..."
          ariaLabel="Tìm kiếm khách hàng"
        />
        {meta && (
          <p className="text-xs text-muted-foreground">
            Tổng cộng{" "}
            <span className="font-mono font-semibold text-foreground">
              {meta.total}
            </span>{" "}
            khách hàng
          </p>
        )}
      </div>

      <Table
        isLoading={customersQuery.isLoading}
        data={customers}
        emptyState={{
          icon: UsersRound,
          title: keyword
            ? "Không tìm thấy khách hàng phù hợp"
            : "Chưa có khách hàng nào trong danh bạ",
          description: keyword
            ? `Không có hồ sơ khách hàng nào khớp với "${keyword}".`
            : "Thêm khách hàng để theo dõi công nợ, tổng doanh số và chọn nhanh khi lập đơn xuất bán.",
          isFiltered: Boolean(keyword),
          onResetFilter: () => setKeyword(""),
          action: !keyword ? <CreateCustomer /> : undefined,
        }}
        columns={[
          {
            title: "Khách hàng & Mã định danh",
            field: "name",
            Cell({ entry }) {
              return (
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-foreground">
                      {entry.name}
                    </span>
                    <Badge variant="neutral" className="font-mono">
                      {entry.code}
                    </Badge>
                  </div>
                  {entry.address && (
                    <p
                      className="flex max-w-xs items-center gap-1 truncate text-xs text-muted-foreground"
                      title={entry.address}
                    >
                      <MapPin className="size-3 shrink-0" />
                      <span className="truncate">{entry.address}</span>
                    </p>
                  )}
                </div>
              );
            },
          },
          {
            title: "Liên hệ",
            field: "phone",
            Cell({ entry }) {
              return (
                <div className="space-y-0.5 text-xs">
                  {entry.phone ? (
                    <div className="flex items-center gap-1.5 font-mono text-foreground">
                      <Phone className="size-3 text-muted-foreground" />
                      <span>{entry.phone}</span>
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Chưa có SĐT</span>
                  )}
                  {entry.email && (
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      <Mail className="size-3" />
                      <span className="truncate max-w-44">{entry.email}</span>
                    </div>
                  )}
                </div>
              );
            },
          },
          {
            title: "Số đơn mua",
            field: "totalOrders",
            className: "text-right",
            Cell({ entry }) {
              return (
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {entry.totalOrders ?? 0}
                </span>
              );
            },
          },
          {
            title: "Tổng chi tiêu",
            field: "totalSpent",
            className: "text-right",
            Cell({ entry }) {
              return (
                <span className="font-mono font-semibold text-primary tabular-nums">
                  {formatCurrency(entry.totalSpent ?? 0)}
                </span>
              );
            },
          },
          {
            title: "Trạng thái",
            field: "active",
            Cell({ entry }) {
              return (
                <Badge variant={entry.active ? "success" : "neutral"}>
                  {entry.active ? "Hoạt động" : "Tạm ngưng"}
                </Badge>
              );
            },
          },
          {
            title: "Thao tác",
            field: "id",
            className: "w-32 text-right",
            Cell({ entry }) {
              return (
                <div className="flex items-center justify-end gap-1.5">
                  <CustomerOrdersDrawer customer={entry} />
                  <UpdateCustomer customer={entry} />
                  <DeleteCustomer customer={entry} />
                </div>
              );
            },
          },
        ]}
        pagination={
          meta
            ? {
                totalPages: Math.ceil(meta.total / meta.size),
                currentPage: meta.page,
                rootUrl: paths.app.customer.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
