import { Ruler } from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { useUnits } from "@/features/units/api/get-units";
import { formatDateTime } from "@/utils/format";

import { CreateUnit } from "./creat-unit";
import { DeleteUnit } from "./delete-unit";
import { UpdateUnit } from "./update-unit";

export const UnitsList = () => {
  const [searchParams] = useSearchParams();
  const [keyword, setKeyword] = React.useState("");
  const page = +(searchParams.get("page") || 1);
  const unitsQuery = useUnits({ page, size: 10 });

  const units = React.useMemo(
    () => unitsQuery.data?.data ?? [],
    [unitsQuery.data],
  );
  const meta = unitsQuery.data?.meta;

  const filteredUnits = React.useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return units;
    return units.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.code?.toLowerCase().includes(q) ||
        u.description?.toLowerCase().includes(q),
    );
  }, [units, keyword]);

  if (unitsQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách đơn vị tính"
        onRetry={() => unitsQuery.refetch()}
        isRetrying={unitsQuery.isFetching}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm theo tên hoặc mã đơn vị..."
          ariaLabel="Tìm kiếm đơn vị tính"
        />
        {meta && (
          <p className="text-xs text-muted-foreground">
            Tổng cộng{" "}
            <span className="font-mono font-semibold text-foreground">
              {meta.total}
            </span>{" "}
            đơn vị đo lường
          </p>
        )}
      </div>

      <Table
        isLoading={unitsQuery.isLoading}
        data={filteredUnits}
        emptyState={{
          icon: Ruler,
          title: keyword
            ? "Không tìm thấy đơn vị tính phù hợp"
            : "Chưa có đơn vị tính nào",
          description: keyword
            ? `Không có đơn vị nào khớp với từ khóa "${keyword}".`
            : "Hãy tạo các đơn vị cơ bản như Cái, Hộp, Thùng, Kilogram để gắn quy cách cho sản phẩm.",
          isFiltered: !!keyword,
          onResetFilter: () => setKeyword(""),
          action: !keyword ? <CreateUnit /> : undefined,
        }}
        columns={[
          {
            title: "Tên đơn vị",
            field: "name",
            Cell({ entry }) {
              return (
                <span className="font-semibold text-foreground">
                  {entry.name}
                </span>
              );
            },
          },
          {
            title: "Mã ký hiệu",
            field: "code",
            Cell({ entry }) {
              return (
                <Badge variant="neutral" className="font-mono uppercase">
                  {entry.code}
                </Badge>
              );
            },
          },
          {
            title: "Mô tả quy cách",
            field: "description",
            Cell({ entry }) {
              return (
                <span
                  className="block max-w-md truncate text-muted-foreground"
                  title={entry.description || ""}
                >
                  {entry.description || "—"}
                </span>
              );
            },
          },
          {
            title: "Cập nhật",
            field: "updatedAt",
            Cell({ entry }) {
              return (
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {formatDateTime(entry.updatedAt || entry.createdAt)}
                </span>
              );
            },
          },
          {
            title: "Thao tác",
            field: "id",
            className: "w-28 text-right",
            Cell({ entry }) {
              return (
                <div className="flex items-center justify-end gap-1.5">
                  <UpdateUnit unit={entry} />
                  <DeleteUnit unitId={entry.id} unitName={entry.name} />
                </div>
              );
            },
          },
        ]}
        pagination={
          meta && !keyword
            ? {
                totalPages: Math.ceil(meta.total / meta.size),
                currentPage: meta.page,
                rootUrl: paths.app.unit.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
