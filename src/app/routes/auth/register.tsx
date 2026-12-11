import { UserPlus } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { AuthLayout } from "@/components/layouts/auth-layout";
import { Button } from "@/components/ui/button";
import { Form, Input } from "@/components/ui/form";
import { Link } from "@/components/ui/link";
import { useNotifications } from "@/components/ui/notifications";
import { paths } from "@/config/paths";
import {
  registerInputSchema,
  useRegister,
} from "@/features/auth/api/register";
import { useAuthStore } from "@/features/auth/store/auth-store";

const RegisterRoute = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");
  const { addNotification } = useNotifications();
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  const registerMutation = useRegister({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: "Đăng ký thành công",
          message: res.message || "Vui lòng đăng nhập bằng tài khoản vừa tạo.",
        });
        navigate(paths.auth.login.getHref(redirectTo), { replace: true });
      },
    },
  });

  if (token || refreshToken) {
    return (
      <Navigate to={redirectTo || paths.app.dashboard.getHref()} replace />
    );
  }

  return (
    <AuthLayout
      title="Đăng ký tài khoản"
      subtitle="Khởi tạo tài khoản nhân sự mới cho hệ thống quản lý kho WMS"
    >
      <Form
        onSubmit={(values) => registerMutation.mutate(values)}
        schema={registerInputSchema}
        options={{
          defaultValues: {
            fullName: "",
            username: "",
            email: "",
            password: "",
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Họ và tên"
              placeholder="Nguyễn Văn A"
              autoComplete="name"
              error={formState.errors["fullName"]}
              registration={register("fullName")}
            />
            <Input
              label="Tên đăng nhập"
              placeholder="nguyenvana"
              autoComplete="username"
              error={formState.errors["username"]}
              registration={register("username")}
            />
            <Input
              type="email"
              label="Địa chỉ Email"
              placeholder="nhanvien@congty.vn"
              autoComplete="email"
              error={formState.errors["email"]}
              registration={register("email")}
            />
            <Input
              type="password"
              label="Mật khẩu"
              placeholder="Tối thiểu 6 ký tự"
              autoComplete="new-password"
              error={formState.errors["password"]}
              registration={register("password")}
            />

            <Button
              type="submit"
              className="w-full"
              isLoading={registerMutation.isPending}
              icon={<UserPlus className="size-4" />}
            >
              Tạo tài khoản
            </Button>
          </>
        )}
      </Form>

      <div className="mt-6 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        Đã có tài khoản?{" "}
        <Link
          to={paths.auth.login.getHref(redirectTo)}
          className="font-semibold text-primary hover:underline"
        >
          Quay lại đăng nhập
        </Link>
      </div>
    </AuthLayout>
  );
};

export default RegisterRoute;
