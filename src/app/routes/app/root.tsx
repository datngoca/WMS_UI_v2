import { Navigate, Outlet, useLocation } from "react-router-dom";

import { DashboardLayout } from "@/components/layouts";
import { ErrorState } from "@/components/ui/error-state";
import { paths } from "@/config/paths";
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
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  if (!token && !refreshToken) {
    const redirectTo = location.pathname + location.search;
    return (
      <Navigate to={paths.auth.login.getHref(redirectTo)} replace />
    );
  }

  return (
    <DashboardLayout>
      <Outlet />
    </DashboardLayout>
  );
};

export default AppRoot;
