import { KeyRound, Users } from "lucide-react";
import * as React from "react";

import { ContentLayout } from "@/components/layouts";
import {
  CreateRoleDrawer,
  RolesList,
} from "@/features/roles/components/roles-list";
import { CreateUserDrawer } from "@/features/users/components/user-drawers";
import { UsersList } from "@/features/users/components/users-list";
import { cn } from "@/utils/cn";

type AccountTab = "users" | "roles";

const AccountRoute = () => {
  const [activeTab, setActiveTab] = React.useState<AccountTab>("users");

  return (
    <ContentLayout
      title="Tài khoản & Phân quyền"
      description="Quản lý danh sách nhân sự vận hành kho và cấu hình vai trò truy cập hệ thống"
      actions={
        activeTab === "users" ? <CreateUserDrawer /> : <CreateRoleDrawer />
      }
    >
      <div className="space-y-5">
        <div
          role="tablist"
          aria-label="Chuyển đổi quản lý người dùng và vai trò"
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card p-1 shadow-2xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "users"}
            onClick={() => setActiveTab("users")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              activeTab === "users"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Users className="size-4" aria-hidden="true" />
            <span>Người dùng hệ thống</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "roles"}
            onClick={() => setActiveTab("roles")}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors",
              activeTab === "roles"
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <KeyRound className="size-4" aria-hidden="true" />
            <span>Vai trò phân quyền</span>
          </button>
        </div>

        {activeTab === "users" ? <UsersList /> : <RolesList />}
      </div>
    </ContentLayout>
  );
};

export default AccountRoute;
