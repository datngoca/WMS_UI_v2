import { Pen } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import type { Unit } from "@/types/api";
import { updateUnitInputSchema, useUpdateUnit } from "../api/update-unit";

type UpdateUnitProps = {
  unit: Unit;
};

export const UpdateUnit = ({ unit }: UpdateUnitProps) => {
  const { addNotification } = useNotifications();
  const formId = `update-unit-${unit.id}`;

  const updateUnitMutation = useUpdateUnit({
    mutationConfig: {
      onSuccess: (value) => {
        addNotification({
          type: "success",
          title: value.message || "Cập nhật đơn vị tính thành công",
        });
      },
    },
  });

  return (
    <FormDrawer
      isDone={updateUnitMutation.isSuccess}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0"
          aria-label={`Chỉnh sửa đơn vị ${unit.name}`}
          title="Chỉnh sửa"
        >
          <Pen className="size-3.5" />
        </Button>
      }
      title={`Chỉnh sửa đơn vị: ${unit.name}`}
      description="Cập nhật tên, mã ký hiệu hoặc mô tả cho đơn vị tính."
      submitButton={
        <Button
          type="submit"
          form={formId}
          size="sm"
          isLoading={updateUnitMutation.isPending}
        >
          Lưu thay đổi
        </Button>
      }
    >
      <Form
        id={formId}
        onSubmit={(values) => {
          updateUnitMutation.mutate({ data: values, unitId: unit.id });
        }}
        schema={updateUnitInputSchema}
        options={{
          defaultValues: {
            name: unit.name ?? "",
            code: unit.code ?? "",
            description: unit.description ?? "",
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Tên đơn vị tính"
              error={formState.errors["name"]}
              registration={register("name")}
              placeholder="Ví dụ: Kilogram"
            />
            <Input
              label="Mã ký hiệu (Code)"
              error={formState.errors["code"]}
              registration={register("code")}
              placeholder="Ví dụ: KG"
              className="font-mono uppercase"
            />
            <Textarea
              label="Mô tả quy cách"
              error={formState.errors["description"]}
              registration={register("description")}
              placeholder="Mô tả chi tiết đơn vị tính..."
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};
