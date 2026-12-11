import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import {
  type CreateUnitInput,
  createUnitInputSchema,
  useCreateUnit,
} from "../api/create-unit";

export const CreateUnit = () => {
  const { addNotification } = useNotifications();
  const createUnitMutation = useCreateUnit({
    mutationConfig: {
      onSuccess: (value) => {
        addNotification({
          type: "success",
          title: value.message || "Tạo đơn vị tính thành công",
        });
      },
    },
  });

  const onSubmit = (values: CreateUnitInput) => {
    createUnitMutation.mutate({ data: values });
  };

  return (
    <FormDrawer
      isDone={createUnitMutation.isSuccess}
      triggerButton={
        <Button size="sm" icon={<Plus className="size-4" />}>
          Thêm đơn vị tính
        </Button>
      }
      title="Thêm đơn vị tính mới"
      description="Khai báo đơn vị đo lường cơ sở hoặc đơn vị đóng gói quy đổi cho hàng hóa."
      submitButton={
        <Button
          form="create-unit"
          type="submit"
          size="sm"
          isLoading={createUnitMutation.isPending}
        >
          Lưu đơn vị
        </Button>
      }
    >
      <Form
        id="create-unit"
        onSubmit={onSubmit}
        schema={createUnitInputSchema}
        options={{
          defaultValues: {
            name: "",
            code: "",
            description: "",
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Tên đơn vị tính"
              info="Ví dụ: Cái, Hộp, Thùng, Kilogram, Lít..."
              error={formState.errors["name"]}
              registration={register("name")}
              placeholder="Ví dụ: Thùng 24 lon"
            />
            <Input
              label="Mã ký hiệu (Code)"
              info="Mã viết tắt dùng để hậu tố cho SKU quy đổi (tự động viết hoa)."
              error={formState.errors["code"]}
              registration={register("code")}
              placeholder="Ví dụ: THUNG, LON, KG"
              className="font-mono uppercase"
            />
            <Textarea
              label="Mô tả quy cách"
              info="Ghi chú bổ sung về quy chuẩn đóng gói hoặc đo lường."
              error={formState.errors["description"]}
              registration={register("description")}
              placeholder="Mô tả chi tiết đơn vị tính (tùy chọn)..."
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};
