import { LogIn } from "lucide-react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";

import { AuthLayout } from "@/components/layouts/auth-layout";
import { Button } from "@/components/ui/button";
import { Form, Input } from "@/components/ui/form";
import { Link } from "@/components/ui/link";
import { useNotifications } from "@/components/ui/notifications";
import { paths } from "@/config/paths";
import { loginInputSchema, useLogin } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";

const LoginRoute = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");
  const { addNotification } = useNotifications();
  const token = useAuthStore((s) => s.token);
  const refreshToken = useAuthStore((s) => s.refreshToken);

  const loginMutation = useLogin({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: "Đăng nhập thành công",
          message: res.message,
        });
        navigate(redirectTo || paths.app.dashboard.getHref(), {
          replace: true,
        });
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
      title="Đăng nhập hệ thống"
      subtitle="Nhập thông tin tài khoản để truy cập không gian quản trị kho"
    >
      <Form
        onSubmit={(values) => loginMutation.mutate(values)}
        schema={loginInputSchema}
        options={{
          defaultValues: {
            username: "",
            password: "",
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Tên đăng nhập"
              placeholder="Nhập tên đăng nhập"
              autoComplete="username"
              error={formState.errors["username"]}
              registration={register("username")}
            />
            <Input
              type="password"
              label="Mật khẩu"
              placeholder="••••••••"
              autoComplete="current-password"
              error={formState.errors["password"]}
              registration={register("password")}
            />

            <Button
              type="submit"
              className="w-full"
              isLoading={loginMutation.isPending}
              icon={<LogIn className="size-4" />}
            >
              Đăng nhập
            </Button>
          </>
        )}
      </Form>

      <div className="mt-6 border-t border-border pt-4 text-center text-sm text-muted-foreground">
        Chưa có tài khoản?{" "}
        <Link
          to={paths.auth.register.getHref(redirectTo)}
          className="font-semibold text-primary hover:underline"
        >
          Đăng ký tài khoản mới
        </Link>
      </div>
    </AuthLayout>
  );
};

export default LoginRoute;
