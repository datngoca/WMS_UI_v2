import { History, Pen, Plus, ShoppingBag, Trash2 } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import { Skeleton } from "@/components/ui/skeleton";
import type { Customer, OrderStatus } from "@/types/api";
import { formatCurrency, formatDateTime } from "@/utils/format";

import {
  type CustomerFormInput,
  customerFormSchema,
  useCreateCustomer,
  useCustomerOrders,
  useDeleteCustomer,
  useUpdateCustomer,
} from "../api/customers-api";

const orderStatusBadge: Record<
  OrderStatus,
  { label: string; variant: "success" | "warning" | "destructive" }
> = {
  CONFIRMED: { label: "Đã xác nhận", variant: "success" },
  PENDING: { label: "Chờ xử lý", variant: "warning" },
  CANCELLED: { label: "Đã hủy", variant: "destructive" },
};

const CustomerFields = ({
  formId,
  initialCustomer,
  onSubmit,
}: {
  formId: string;
  initialCustomer?: Customer;
  onSubmit: (values: CustomerFormInput) => void;
}) => (
  <Form
    id={formId}
    onSubmit={onSubmit}
    schema={customerFormSchema}
    options={{
      defaultValues: {
        code: initialCustomer?.code ?? "",
        name: initialCustomer?.name ?? "",
        phone: initialCustomer?.phone ?? "",
        email: initialCustomer?.email ?? "",
        address: initialCustomer?.address ?? "",
        note: initialCustomer?.note ?? "",
        active: initialCustomer?.active ?? true,
      },
    }}
    className="space-y-4"
  >
    {({ register, formState, watch, setValue }) => {
      const activeVal = watch("active");
      return (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Tên khách hàng *"
              placeholder="Ví dụ: Công ty TNHH Minh Phát"
              error={formState.errors["name"]}
              registration={register("name")}
            />
            <Input
              label="Mã khách hàng"
              info="Để trống hệ thống sẽ tự sinh mã theo quy chuẩn KH-00001."
              placeholder="Tự sinh KH-00001 nếu trống"
              error={formState.errors["code"]}
              registration={register("code")}
              className="font-mono uppercase"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Số điện thoại"
              placeholder="0987654321"
              error={formState.errors["phone"]}
              registration={register("phone")}
              className="font-mono"
            />
            <Input
              label="Email liên hệ"
              placeholder="lienhe@doitac.vn"
              error={formState.errors["email"]}
              registration={register("email")}
            />
          </div>

          <Input
            label="Địa chỉ nhận hàng"
            placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố..."
            error={formState.errors["address"]}
            registration={register("address")}
          />

          <Textarea
            label="Ghi chú khách hàng"
            placeholder="Chính sách chiết khấu, khung giờ giao hàng ưu tiên..."
            error={formState.errors["note"]}
            registration={register("note")}
          />

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
            <div>
              <span className="text-sm font-medium text-foreground">
                Trạng thái giao dịch
              </span>
              <p className="text-xs text-muted-foreground">
                Cho phép chọn khách hàng này khi tạo đơn xuất bán mới
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(activeVal)}
              onChange={(e) => setValue("active", e.target.checked)}
              className="size-4 accent-primary cursor-pointer"
            />
          </label>
        </>
      );
    }}
  </Form>
);

export const CreateCustomer = () => {
  const { addNotification } = useNotifications();
  const createMutation = useCreateCustomer({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Thêm khách hàng mới thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      isDone={createMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Thêm khách hàng
        </Button>
      }
      title="Thêm khách hàng / Đối tác mới"
      description="Lưu thông tin liên hệ và tự động đồng bộ lịch sử mua hàng theo số điện thoại."
      submitButton={
        <Button
          form="create-customer-form"
          type="submit"
          size="sm"
          isLoading={createMutation.isPending}
        >
          Lưu khách hàng
        </Button>
      }
    >
      <CustomerFields
        formId="create-customer-form"
        onSubmit={(values) => createMutation.mutate({ data: values })}
      />
    </FormDrawer>
  );
};

export const UpdateCustomer = ({ customer }: { customer: Customer }) => {
  const { addNotification } = useNotifications();
  const formId = `update-customer-${customer.id}`;
  const updateMutation = useUpdateCustomer({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Cập nhật thông tin khách hàng thành công",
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
          aria-label={`Chỉnh sửa khách hàng ${customer.name}`}
          title="Chỉnh sửa"
        >
          <Pen className="size-3.5" />
        </Button>
      }
      title={`Cập nhật: ${customer.name}`}
      description={`Mã khách hàng: ${customer.code}`}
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
      <CustomerFields
        formId={formId}
        initialCustomer={customer}
        onSubmit={(values) =>
          updateMutation.mutate({ customerId: customer.id, data: values })
        }
      />
    </FormDrawer>
  );
};

export const DeleteCustomer = ({ customer }: { customer: Customer }) => {
  const { addNotification } = useNotifications();
  const deleteMutation = useDeleteCustomer({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa khách hàng",
        });
      },
    },
  });

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteMutation.isSuccess}
      title="Xóa hồ sơ khách hàng"
      body={`Bạn có chắc chắn muốn xóa khách hàng "${customer.name}" (${customer.code})? Các đơn hàng đã phát sinh trước đây vẫn được giữ nguyên trong lịch sử bán hàng.`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Xóa khách hàng ${customer.name}`}
          title="Xóa"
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
          onClick={() => deleteMutation.mutate({ customerId: customer.id })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};

export const CustomerOrdersDrawer = ({ customer }: { customer: Customer }) => {
  const [open, setOpen] = React.useState(false);
  const ordersQuery = useCustomerOrders(customer.id, open);
  const orders = ordersQuery.data?.data ?? [];

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Xem lịch sử mua hàng của ${customer.name}`}
          title="Lịch sử mua hàng"
        >
          <History className="size-3.5" />
        </Button>
      </DrawerTrigger>
      <DrawerContent className="flex h-full w-full flex-col justify-between p-0 sm:max-w-[580px]">
        <DrawerHeader className="border-b border-border px-6 py-4 text-left">
          <div className="flex items-center gap-2">
            <Badge variant="info" className="font-mono">
              {customer.code}
            </Badge>
            <Badge variant={customer.active ? "success" : "neutral"}>
              {customer.active ? "Đang giao dịch" : "Ngừng giao dịch"}
            </Badge>
          </div>
          <DrawerTitle className="mt-1 font-display text-lg font-bold">
            {customer.name}
          </DrawerTitle>
          <DrawerDescription>
            {customer.phone || "Chưa có SĐT"} • {customer.address || "Chưa cập nhật địa chỉ"}
          </DrawerDescription>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-muted/30 p-3.5">
              <span className="text-xs text-muted-foreground">Số đơn hợp lệ</span>
              <p className="mt-1 font-mono text-xl font-bold text-foreground tabular-nums">
                {customer.totalOrders ?? 0} đơn
              </p>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3.5">
              <span className="text-xs text-muted-foreground">Tổng giá trị mua</span>
              <p className="mt-1 font-mono text-xl font-bold text-primary tabular-nums">
                {formatCurrency(customer.totalSpent ?? 0)}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-foreground">
              Lịch sử đơn hàng ({orders.length})
            </h3>
            {ordersQuery.isLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-10 text-center">
                <ShoppingBag className="mx-auto size-7 text-muted-foreground" />
                <p className="mt-2 text-xs font-medium text-foreground">
                  Khách hàng chưa có đơn xuất bán nào
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {orders.map((ord) => {
                  const st = orderStatusBadge[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-border bg-card p-3.5 text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-foreground">
                          {ord.orderCode}
                        </span>
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>{formatDateTime(ord.createdAt)}</span>
                        <span className="font-mono font-semibold text-foreground tabular-nums">
                          {formatCurrency(ord.totalAmount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DrawerFooter className="border-t border-border bg-muted/30 px-6 py-3.5">
          <DrawerClose asChild>
            <Button variant="outline" size="sm">
              Đóng
            </Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
