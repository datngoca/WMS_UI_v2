import { ShieldUser } from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";

import { useUsers } from "../api/get-users";
import {
  CreateUserDrawer,
  DeleteUserDialog,
  UpdateUserDrawer,
} from "./user-drawers";

export const UsersList = () => {
  const [searchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);
  const [keyword, setKeyword] = React.useState("");

  const usersQuery = useUsers({ page, size: 10 });

  const users = React.useMemo(
    () => usersQuery.data?.data ?? [],
    [usersQuery.data],
  );
  const meta = usersQuery.data?.meta;

  const filteredUsers = React.useMemo(() => {
    const q = keyword.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.username?.toLowerCase().includes(q) ||
        u.fullName?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q),
    );
  }, [users, keyword]);

  if (usersQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách người dùng"
        onRetry={() => usersQuery.refetch()}
        isRetrying={usersQuery.isFetching}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Tìm theo username, họ tên hoặc email..."
          ariaLabel="Tìm kiếm người dùng"
        />
        {meta && (
          <p className="text-xs text-muted-foreground">
            Tổng cộng{" "}
            <span className="font-mono font-semibold text-foreground">
              {meta.total}
            </span>{" "}
            tài khoản
          </p>
        )}
      </div>

      <Table
        isLoading={usersQuery.isLoading}
        data={filteredUsers}
        emptyState={{
          icon: ShieldUser,
          title: keyword
            ? "Không tìm thấy người dùng phù hợp"
            : "Chưa có tài khoản nào",
          description: keyword
            ? `Không có tài khoản nào khớp với "${keyword}".`
            : "Tạo tài khoản nhân sự để phân quyền vận hành hệ thống kho.",
          isFiltered: Boolean(keyword),
          onResetFilter: () => setKeyword(""),
          action: !keyword ? <CreateUserDrawer /> : undefined,
        }}
        columns={[
          {
            title: "Tài khoản & Họ tên",
            field: "username",
            Cell({ entry }) {
              return (
                <div className="flex items-center gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/12 font-mono text-xs font-bold uppercase text-primary">
                    {(entry.fullName || entry.username || "U").slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {entry.fullName || entry.username}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      @{entry.username}
                    </p>
                  </div>
                </div>
              );
            },
          },
          {
            title: "Email",
            field: "email",
            Cell({ entry }) {
              return (
                <span className="text-muted-foreground">
                  {entry.email || "—"}
                </span>
              );
            },
          },
          {
            title: "Vai trò",
            field: "roles",
            Cell({ entry }) {
              if (!entry.roles?.length) {
                return <Badge variant="neutral">Chưa gán</Badge>;
              }
              return (
                <div className="flex flex-wrap gap-1">
                  {entry.roles.map((r) => (
                    <Badge
                      key={r.id}
                      variant={r.name === "ROLE_ADMIN" ? "info" : "neutral"}
                      className="font-mono"
                    >
                      {r.name}
                    </Badge>
                  ))}
                </div>
              );
            },
          },
          {
            title: "Trạng thái",
            field: "active",
            Cell({ entry }) {
              return (
                <Badge variant={entry.active !== false ? "success" : "destructive"}>
                  {entry.active !== false ? "Đang hoạt động" : "Đã khóa"}
                </Badge>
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
                  <UpdateUserDrawer user={entry} />
                  <DeleteUserDialog user={entry} />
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
                rootUrl: paths.app.account.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
