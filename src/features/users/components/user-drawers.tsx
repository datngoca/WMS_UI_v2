import { Pen, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import { Form, FormDrawer, Input } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { useRoles } from "@/features/roles/api/roles-api";
import type { User } from "@/types/api";

import {
  createUserSchema,
  updateUserSchema,
  useCreateUser,
  useDeleteUser,
  useUpdateUser,
} from "../api/users-api";

export const CreateUserDrawer = () => {
  const { addNotification } = useNotifications();
  const rolesQuery = useRoles();
  const allRoles = rolesQuery.data?.data ?? [];

  const createMutation = useCreateUser({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Tạo tài khoản nhân sự thành công",
        });
      },
    },
  });

  const defaultRoleId =
    allRoles.find((r) => r.name === "ROLE_USER")?.id ?? allRoles[0]?.id;

  return (
    <FormDrawer
      isDone={createMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Thêm tài khoản
        </Button>
      }
      title="Thêm tài khoản người dùng"
      description="Khởi tạo tài khoản truy cập hệ thống kho và phân quyền vai trò tương ứng."
      submitButton={
        <Button
          form="create-user-form"
          type="submit"
          size="sm"
          isLoading={createMutation.isPending}
        >
          Tạo tài khoản
        </Button>
      }
    >
      <Form
        id="create-user-form"
        onSubmit={(values) =>
          createMutation.mutate({ data: values, allRoles })
        }
        schema={createUserSchema}
        options={{
          defaultValues: {
            fullName: "",
            username: "",
            email: "",
            password: "",
            active: true,
            roleIds: defaultRoleId ? [defaultRoleId] : [],
          },
        }}
        className="space-y-4"
      >
        {({ register, formState, watch, setValue }) => {
          const selectedRoleIds = watch("roleIds") ?? [];
          const activeVal = watch("active");

          const toggleRole = (rid: number) => {
            const exists = selectedRoleIds.includes(rid);
            const next = exists
              ? selectedRoleIds.filter((id) => id !== rid)
              : [...selectedRoleIds, rid];
            setValue("roleIds", next, { shouldValidate: true });
          };

          return (
            <>
              <Input
                label="Họ và tên *"
                placeholder="Nguyễn Văn B"
                error={formState.errors["fullName"]}
                registration={register("fullName")}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Tên đăng nhập *"
                  placeholder="nhanvien_kho"
                  error={formState.errors["username"]}
                  registration={register("username")}
                  className="font-mono"
                />
                <Input
                  type="password"
                  label="Mật khẩu *"
                  placeholder="Tối thiểu 6 ký tự"
                  error={formState.errors["password"]}
                  registration={register("password")}
                />
              </div>
              <Input
                type="email"
                label="Email *"
                placeholder="nhanvien@wms.vn"
                error={formState.errors["email"]}
                registration={register("email")}
              />

              <div className="space-y-2">
                <span className="text-sm font-medium text-foreground">
                  Gán vai trò *
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {allRoles.map((role) => {
                    const checked = selectedRoleIds.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-xs transition-colors hover:border-primary/40"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(role.id)}
                          className="size-4 accent-primary"
                        />
                        <span className="font-mono font-semibold text-foreground">
                          {role.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {formState.errors.roleIds?.message && (
                  <p className="text-xs text-destructive">
                    {formState.errors.roleIds.message}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
                <div>
                  <span className="text-sm font-medium text-foreground">
                    Kích hoạt tài khoản
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Cho phép tài khoản này đăng nhập hệ thống
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(activeVal)}
                  onChange={(e) => setValue("active", e.target.checked)}
                  className="size-4 accent-primary"
                />
              </label>
            </>
          );
        }}
      </Form>
    </FormDrawer>
  );
};

export const UpdateUserDrawer = ({ user }: { user: User }) => {
  const { addNotification } = useNotifications();
  const rolesQuery = useRoles();
  const allRoles = rolesQuery.data?.data ?? [];
  const formId = `update-user-${user.id}`;

  const updateMutation = useUpdateUser({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Cập nhật người dùng thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      isDone={updateMutation.isSuccess}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Chỉnh sửa người dùng ${user.username}`}
          title="Chỉnh sửa"
        >
          <Pen className="size-3.5" />
        </Button>
      }
      title={`Cập nhật tài khoản: ${user.username}`}
      description="Chỉnh sửa hồ sơ, quyền hạn hoặc đặt mật khẩu mới."
      submitButton={
        <Button
          form={formId}
          type="submit"
          size="sm"
          isLoading={updateMutation.isPending}
        >
          Lưu thay đổi
        </Button>
      }
    >
      <Form
        id={formId}
        onSubmit={(values) =>
          updateMutation.mutate({ userId: user.id, data: values, allRoles })
        }
        schema={updateUserSchema}
        options={{
          defaultValues: {
            fullName: user.fullName ?? "",
            username: user.username ?? "",
            email: user.email ?? "",
            password: "",
            active: user.active !== false,
            roleIds: user.roles?.map((r) => r.id) ?? [],
          },
        }}
        className="space-y-4"
      >
        {({ register, formState, watch, setValue }) => {
          const selectedRoleIds = watch("roleIds") ?? [];
          const activeVal = watch("active");

          const toggleRole = (rid: number) => {
            const exists = selectedRoleIds.includes(rid);
            const next = exists
              ? selectedRoleIds.filter((id) => id !== rid)
              : [...selectedRoleIds, rid];
            setValue("roleIds", next, { shouldValidate: true });
          };

          return (
            <>
              <Input
                label="Họ và tên *"
                error={formState.errors["fullName"]}
                registration={register("fullName")}
              />
              <Input
                label="Tên đăng nhập *"
                error={formState.errors["username"]}
                registration={register("username")}
                className="font-mono"
              />
              <Input
                type="email"
                label="Email *"
                error={formState.errors["email"]}
                registration={register("email")}
              />
              <Input
                type="password"
                label="Đặt lại mật khẩu mới (Tùy chọn)"
                placeholder="Để trống nếu giữ nguyên mật khẩu hiện tại"
                error={formState.errors["password"]}
                registration={register("password")}
              />

              <div className="space-y-2">
                <span className="text-sm font-medium text-foreground">
                  Vai trò phân quyền *
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {allRoles.map((role) => {
                    const checked = selectedRoleIds.includes(role.id);
                    return (
                      <label
                        key={role.id}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-card px-3 py-2 text-xs"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(role.id)}
                          className="size-4 accent-primary"
                        />
                        <span className="font-mono font-semibold text-foreground">
                          {role.name}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {formState.errors.roleIds?.message && (
                  <p className="text-xs text-destructive">
                    {formState.errors.roleIds.message}
                  </p>
                )}
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
                <div>
                  <span className="text-sm font-medium text-foreground">
                    Trạng thái hoạt động
                  </span>
                  <p className="text-xs text-muted-foreground">
                    Tắt để tạm khóa quyền truy cập của tài khoản
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(activeVal)}
                  onChange={(e) => setValue("active", e.target.checked)}
                  className="size-4 accent-primary"
                />
              </label>
            </>
          );
        }}
      </Form>
    </FormDrawer>
  );
};

export const DeleteUserDialog = ({ user }: { user: User }) => {
  const { addNotification } = useNotifications();
  const isRootAdmin = user.username === "admin";
  const deleteMutation = useDeleteUser({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa tài khoản",
        });
      },
    },
  });

  if (isRootAdmin) return null;

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteMutation.isSuccess}
      title="Xóa tài khoản người dùng"
      body={`Bạn có chắc chắn muốn xóa tài khoản "${user.username}" (${user.fullName || ""})?`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Xóa tài khoản ${user.username}`}
          title="Xóa tài khoản"
        >
          <Trash2 className="size-3.5" />
        </Button>
      }
      confirmButton={
        <Button
          size="sm"
          variant="destructive"
          type="button"
          isLoading={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate({ userId: user.id })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};
