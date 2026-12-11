import { KeyRound, Pen, Plus, Shield, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import { ErrorState } from "@/components/ui/error-state";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { Table } from "@/components/ui/table";
import type { Role } from "@/types/api";

import {
  type RoleFormInput,
  roleFormSchema,
  useCreateRole,
  useDeleteRole,
  useRoles,
  useUpdateRole,
} from "../api/roles-api";

export const CreateRoleDrawer = () => {
  const { addNotification } = useNotifications();
  const createMutation = useCreateRole({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Tạo vai trò thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      isDone={createMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Thêm vai trò
        </Button>
      }
      title="Thêm vai trò phân quyền"
      description="Hệ thống sẽ tự động chuẩn hóa tiền tố ROLE_ nếu bạn chỉ nhập tên ngắn."
      submitButton={
        <Button
          form="create-role-form"
          type="submit"
          size="sm"
          isLoading={createMutation.isPending}
        >
          Lưu vai trò
        </Button>
      }
    >
      <Form
        id="create-role-form"
        onSubmit={(values: RoleFormInput) =>
          createMutation.mutate({ data: values })
        }
        schema={roleFormSchema}
        options={{ defaultValues: { name: "", description: "" } }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Mã vai trò *"
              placeholder="Ví dụ: ROLE_WAREHOUSE_STAFF"
              error={formState.errors["name"]}
              registration={register("name")}
              className="font-mono uppercase"
            />
            <Textarea
              label="Mô tả quyền hạn"
              placeholder="Phạm vi công việc của vai trò này..."
              error={formState.errors["description"]}
              registration={register("description")}
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};

const UpdateRoleDrawer = ({ role }: { role: Role }) => {
  const { addNotification } = useNotifications();
  const formId = `update-role-${role.id}`;
  const updateMutation = useUpdateRole({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Cập nhật vai trò thành công",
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
          aria-label={`Chỉnh sửa vai trò ${role.name}`}
          title="Chỉnh sửa"
        >
          <Pen className="size-3.5" />
        </Button>
      }
      title={`Cập nhật vai trò: ${role.name}`}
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
        onSubmit={(values: RoleFormInput) =>
          updateMutation.mutate({ roleId: role.id, data: values })
        }
        schema={roleFormSchema}
        options={{
          defaultValues: {
            name: role.name ?? "",
            description: role.description ?? "",
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Mã vai trò *"
              error={formState.errors["name"]}
              registration={register("name")}
              className="font-mono uppercase"
            />
            <Textarea
              label="Mô tả quyền hạn"
              error={formState.errors["description"]}
              registration={register("description")}
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};

const DeleteRoleDialog = ({ role }: { role: Role }) => {
  const { addNotification } = useNotifications();
  const isCoreRole = role.name === "ROLE_ADMIN" || role.name === "ROLE_USER";
  const deleteMutation = useDeleteRole({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa vai trò",
        });
      },
    },
  });

  if (isCoreRole) {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled
        className="size-8 p-0 opacity-40"
        aria-label="Vai trò mặc định của hệ thống"
        title="Không thể xóa vai trò mặc định của hệ thống"
      >
        <KeyRound className="size-3.5" />
      </Button>
    );
  }

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteMutation.isSuccess}
      title="Xóa vai trò hệ thống"
      body={`Bạn có chắc chắn muốn xóa vai trò "${role.name}"?`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Xóa vai trò ${role.name}`}
          title="Xóa vai trò"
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
          onClick={() => deleteMutation.mutate({ roleId: role.id })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};

export const RolesList = () => {
  const rolesQuery = useRoles();

  if (rolesQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách vai trò"
        onRetry={() => rolesQuery.refetch()}
        isRetrying={rolesQuery.isFetching}
      />
    );
  }

  const roles = rolesQuery.data?.data ?? [];

  return (
    <Table
      isLoading={rolesQuery.isLoading}
      data={roles}
      emptyState={{
        icon: Shield,
        title: "Chưa có vai trò nào",
        description: "Tạo vai trò để phân quyền cho các tài khoản nhân sự trong kho.",
        action: <CreateRoleDrawer />,
      }}
      columns={[
        {
          title: "Mã vai trò",
          field: "name",
          Cell({ entry }) {
            return (
              <Badge
                variant={entry.name === "ROLE_ADMIN" ? "info" : "neutral"}
                className="font-mono"
              >
                {entry.name}
              </Badge>
            );
          },
        },
        {
          title: "Mô tả chức năng",
          field: "description",
          Cell({ entry }) {
            return (
              <span className="text-muted-foreground">
                {entry.description ||
                  (entry.name === "ROLE_ADMIN"
                    ? "Quản trị viên toàn quyền hệ thống kho"
                    : entry.name === "ROLE_USER"
                      ? "Nhân viên vận hành tiêu chuẩn"
                      : "—")}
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
                <UpdateRoleDrawer role={entry} />
                <DeleteRoleDialog role={entry} />
              </div>
            );
          },
        },
      ]}
    />
  );
};
