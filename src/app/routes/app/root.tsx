import * as React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

import { DashboardLayout } from "@/components/layouts";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { Spinner } from "@/components/ui/spinner";
import { paths } from "@/config/paths";
import { useCurrentUser } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";

export const ErrorBoundary = () => {
  return (
    <DashboardLayout>
      <ErrorState
        title="Không thể hiển thị trang này"
        message="Đã xảy ra lỗi khi tải dữ liệu cho phân hệ. Vui lòng tải lại trang hoặc kiểm tra dịch vụ Backend."
        onRetry={() => window.location.reload()}
      />
    </DashboardLayout>
  );
};

const AppRoot = () => {
  const location = useLocation();
  const { addNotification } = useNotifications();
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const hasSession = Boolean(token || refreshToken);
  const meQuery = useCurrentUser();
  const notifiedRef = React.useRef(false);

  const currentUser = meQuery.data?.data;
  const isAdmin = Boolean(
    currentUser?.roles?.some((r) => r.name === "ROLE_ADMIN"),
  );
  const isDenied = Boolean(hasSession && currentUser && !isAdmin);

  React.useEffect(() => {
    if (isDenied && !notifiedRef.current) {
      notifiedRef.current = true;
      addNotification({
        type: "warning",
        title: "Không có quyền truy cập",
        message:
          "Chỉ tài khoản Quản trị viên (Admin) mới được phép vào Trang quản trị.",
      });
    }
  }, [isDenied, addNotification]);

  if (!hasSession) {
    const redirectTo = location.pathname + location.search;
    return <Navigate to={paths.auth.login.getHref(redirectTo)} replace />;
  }

  if (meQuery.isLoading || (!currentUser && !meQuery.isError)) {
    return (
      <div className="flex h-dvh w-full flex-col items-center justify-center gap-3 bg-background text-foreground">
        <Spinner size="lg" />
        <p className="text-sm font-medium text-muted-foreground">
          Đang xác thực quyền Quản trị viên...
        </p>
      </div>
    );
  }

  if (meQuery.isError) {
    return (
      <div className="flex h-dvh w-full items-center justify-center bg-background p-6">
        <ErrorState
          title="Không thể xác thực quyền truy cập"
          message="Vui lòng kiểm tra kết nối máy chủ hoặc đăng nhập lại."
          onRetry={() => meQuery.refetch()}
        />
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to={paths.shop.getHref()} replace />;
  }

  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
};

export default AppRoot;
