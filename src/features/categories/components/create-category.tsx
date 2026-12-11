import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormDrawer, Input, Textarea } from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import {
  type CreateCategoryInput,
  createCategoryInputSchema,
  useCreateCategory,
} from "../api/create-categrory";

type CreateCategoryProps = {
  parent?: { id: number; name: string };
  compact?: boolean;
};

export const CreateCategory = ({
  parent,
  compact = false,
}: CreateCategoryProps) => {
  const { addNotification } = useNotifications();
  const formId = parent ? `create-category-sub-${parent.id}` : "create-category-root";

  const createCategoryMutation = useCreateCategory({
    mutationConfig: {
      onSuccess: (value) => {
        addNotification({
          type: "success",
          title: value.message || "Tạo danh mục thành công",
        });
      },
    },
  });

  const onSubmit = (values: CreateCategoryInput) => {
    createCategoryMutation.mutate({
      data: {
        name: values.name,
        description: values.description,
        parentId: parent?.id ?? null,
      },
    });
  };

  return (
    <FormDrawer
      isDone={createCategoryMutation.isSuccess}
      triggerButton={
        compact ? (
          <Button
            size="sm"
            variant="ghost"
            className="size-7 p-0 text-muted-foreground hover:text-primary"
            aria-label={`Thêm danh mục con vào ${parent?.name ?? "gốc"}`}
            title={parent ? `Thêm danh mục con vào "${parent.name}"` : "Thêm danh mục"}
            onClick={(e) => e.stopPropagation()}
          >
            <Plus className="size-3.5" />
          </Button>
        ) : (
          <Button size="sm" icon={<Plus className="size-4" />}>
            {parent ? "Thêm danh mục con" : "Thêm danh mục gốc"}
          </Button>
        )
      }
      title={parent ? `Thêm danh mục con` : "Thêm danh mục gốc mới"}
      description={
        parent
          ? `Danh mục mới sẽ trực thuộc nhánh "${parent.name}".`
          : "Khởi tạo nhóm ngành hàng cấp cao nhất trong hệ thống kho."
      }
      submitButton={
        <Button
          form={formId}
          type="submit"
          size="sm"
          isLoading={createCategoryMutation.isPending}
        >
          Tạo danh mục
        </Button>
      }
    >
      <Form
        id={formId}
        onSubmit={onSubmit}
        schema={createCategoryInputSchema}
        options={{
          defaultValues: {
            name: "",
            description: "",
            parentId: parent?.id ?? null,
          },
        }}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            {parent && (
              <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Danh mục cha: </span>
                <span className="font-semibold text-foreground">{parent.name}</span>
              </div>
            )}

            <Input
              label="Tên danh mục"
              info="Tên danh mục phải là duy nhất trong hệ thống (tự động tạo đường dẫn slug)."
              error={formState.errors["name"]}
              registration={register("name")}
              placeholder="Ví dụ: Thiết bị điện tử, Đồ uống đóng lon..."
            />

            <Textarea
              label="Mô tả danh mục"
              error={formState.errors["description"]}
              registration={register("description")}
              placeholder="Ghi chú đặc điểm bảo quản hoặc phân loại hàng hóa..."
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};
