import { LogOut, UserCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { ContentLayout } from "@/components/layouts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { paths } from "@/config/paths";
import { logoutFromServer, useCurrentUser } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";

const ProfileRoute = () => {
  const navigate = useNavigate();
  const { username, refreshToken, clearSession } = useAuthStore();
  const meQuery = useCurrentUser();

  const handleLogout = async () => {
    try {
      await logoutFromServer(refreshToken);
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất cục bộ
    } finally {
      clearSession();
      navigate(paths.auth.login.getHref(), { replace: true });
    }
  };

  if (meQuery.isError) {
    return (
      <ContentLayout
        title="Hồ sơ cá nhân"
        description="Thông tin tài khoản và quyền hạn truy cập hiện tại trên hệ thống kho"
      >
        <ErrorState
          title="Không thể tải thông tin hồ sơ"
          onRetry={() => meQuery.refetch()}
          isRetrying={meQuery.isFetching}
        />
      </ContentLayout>
    );
  }

  const user = meQuery.data?.data;

  return (
    <ContentLayout
      title="Hồ sơ cá nhân"
      description="Thông tin tài khoản và quyền hạn truy cập hiện tại trên hệ thống kho"
      actions={
        <>
          <Button
            variant="outline"
            size="sm"
            icon={<UserCheck className="size-4" />}
            onClick={() => navigate(paths.app.account.getHref())}
          >
            Quản lý tài khoản
          </Button>
          <Button
            variant="destructive"
            size="sm"
            icon={<LogOut className="size-4" />}
            onClick={handleLogout}
          >
            Đăng xuất
          </Button>
        </>
      }
    >
      <div className="max-w-3xl rounded-xl border border-border bg-card p-6 shadow-2xs space-y-6">
        {meQuery.isLoading ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 border-b border-border pb-5">
              <Skeleton className="size-14 rounded-2xl" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3.5 w-28" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-primary/12 font-display text-xl font-bold uppercase text-primary">
                {(user?.fullName || username || "U").slice(0, 2)}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-foreground">
                  {user?.fullName || username}
                </h2>
                <p className="font-mono text-xs text-muted-foreground mt-0.5">
                  @{user?.username || username}
                </p>
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Tên đăng nhập
                </dt>
                <dd className="mt-1 font-mono font-semibold text-foreground">
                  {user?.username || username}
                </dd>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Địa chỉ Email
                </dt>
                <dd className="mt-1 font-medium text-foreground">
                  {user?.email || "Chưa cập nhật"}
                </dd>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Trạng thái tài khoản
                </dt>
                <dd className="mt-1">
                  <Badge variant={user?.active !== false ? "success" : "destructive"}>
                    {user?.active !== false ? "Đang hoạt động" : "Đã khóa"}
                  </Badge>
                </dd>
              </div>

              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  Vai trò phân quyền
                </dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {user?.roles?.length ? (
                    user.roles.map((r) => (
                      <Badge key={r.id} variant="info" className="font-mono">
                        {r.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">
                      Chưa phân quyền
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </>
        )}
      </div>
    </ContentLayout>
  );
};

export default ProfileRoute;
