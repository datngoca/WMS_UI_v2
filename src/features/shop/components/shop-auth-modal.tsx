import { LogIn, ShoppingBag, UserPlus } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, Input } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { loginInputSchema, useLogin } from "@/features/auth/api/login";
import {
  registerInputSchema,
  useRegister,
} from "@/features/auth/api/register";
import { cn } from "@/utils/cn";

type ShopAuthModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "login" | "register";
};

export const ShopAuthModal = ({
  open,
  onOpenChange,
  defaultTab = "login",
}: ShopAuthModalProps) => {
  const [tab, setTab] = React.useState<"login" | "register">(defaultTab);
  const { addNotification } = useNotifications();

  const loginMutation = useLogin({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: "Đăng nhập thành công",
          message: `Chào mừng ${res.data?.username} quay trở lại!`,
        });
        onOpenChange(false);
      },
    },
  });

  const registerMutation = useRegister({
    mutationConfig: {
      onSuccess: () => {
        addNotification({
          type: "success",
          title: "Đăng ký tài khoản thành công",
          message: "Vui lòng đăng nhập để bắt đầu mua sắm & theo dõi đơn hàng.",
        });
        setTab("login");
      },
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader className="space-y-2 text-left">
          <div className="flex items-center gap-2 text-primary">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary/12">
              <ShoppingBag className="size-4" aria-hidden="true" />
            </span>
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              Thành viên DATNGOC Mart
            </span>
          </div>
          <DialogTitle className="font-display text-xl font-bold text-foreground">
            {tab === "login"
              ? "Đăng nhập tài khoản mua sắm"
              : "Tạo tài khoản khách hàng"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {tab === "login"
              ? "Đăng nhập để lưu lịch sử mua sắm và đặt lại đơn cũ nhanh chóng."
              : "Đăng ký miễn phí trong 30 giây để lưu giỏ hàng và xem lịch sử đơn hàng."}
          </DialogDescription>
        </DialogHeader>

        {/* Tab Switcher */}
        <div
          role="tablist"
          className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/40 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "login"}
            onClick={() => setTab("login")}
            className={cn(
              "cursor-pointer rounded-md py-1.5 text-xs font-semibold transition-colors",
              tab === "login"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "register"}
            onClick={() => setTab("register")}
            className={cn(
              "cursor-pointer rounded-md py-1.5 text-xs font-semibold transition-colors",
              tab === "register"
                ? "bg-card text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            Đăng ký mới
          </button>
        </div>

        {tab === "login" ? (
          <Form
            key="shop-login"
            onSubmit={(values) => loginMutation.mutate(values)}
            schema={loginInputSchema}
            options={{ defaultValues: { username: "", password: "" } }}
            className="space-y-4 pt-1"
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
                  className="w-full font-semibold"
                  isLoading={loginMutation.isPending}
                  icon={<LogIn className="size-4" />}
                >
                  Đăng nhập
                </Button>
              </>
            )}
          </Form>
        ) : (
          <Form
            key="shop-register"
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
            className="space-y-3.5 pt-1"
          >
            {({ register, formState }) => (
              <>
                <Input
                  label="Họ và tên *"
                  placeholder="Nguyễn Văn A"
                  error={formState.errors["fullName"]}
                  registration={register("fullName")}
                />
                <Input
                  label="Tên đăng nhập *"
                  placeholder="nguyenvana"
                  error={formState.errors["username"]}
                  registration={register("username")}
                />
                <Input
                  type="email"
                  label="Email *"
                  placeholder="email@example.com"
                  error={formState.errors["email"]}
                  registration={register("email")}
                />
                <Input
                  type="password"
                  label="Mật khẩu *"
                  placeholder="Tối thiểu 6 ký tự"
                  error={formState.errors["password"]}
                  registration={register("password")}
                />
                <Button
                  type="submit"
                  className="w-full font-semibold"
                  isLoading={registerMutation.isPending}
                  icon={<UserPlus className="size-4" />}
                >
                  Tạo tài khoản khách hàng
                </Button>
              </>
            )}
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
};
