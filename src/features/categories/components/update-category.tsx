import { Pen } from "lucide-react";
import React from "react";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormDrawer,
  Input,
  Textarea,
  TreeSelect,
} from "@/components/ui/form";
import { useNotifications } from "@/components/ui/notifications";
import type { TreeNodeData } from "@/components/ui/tree-select";
import type { Category } from "@/types/api";

import { useCategories } from "../api/get-categories";
import { useCategory } from "../api/get-category";
import {
  updateCategoryInputSchema,
  useUpdateCategory,
} from "../api/update-category";

const collectSubtreeIds = (node: Category): Set<number> => {
  const ids = new Set<number>([node.id]);
  const walk = (items?: Category[]) => {
    if (!items) return;
    for (const child of items) {
      ids.add(child.id);
      walk(child.children);
    }
  };
  walk(node.children);
  return ids;
};

const transformCategoriesToTreeData = (
  items: Category[] = [],
  excludedIds: Set<number>,
): TreeNodeData[] => {
  return items
    .filter((cat) => !excludedIds.has(cat.id))
    .map((cat) => ({
      name: cat.name,
      value: String(cat.id),
      children:
        cat.children && cat.children.length > 0
          ? transformCategoriesToTreeData(cat.children, excludedIds)
          : undefined,
    }));
};

type UpdateCategoryProps = {
  categoryId: number;
  initialCategory?: Category;
  compact?: boolean;
};

export const UpdateCategory = ({
  categoryId,
  initialCategory,
  compact = false,
}: UpdateCategoryProps) => {
  const { addNotification } = useNotifications();
  const formId = `update-category-${categoryId}`;

  const categoriesQuery = useCategories({});
  const categories = React.useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );

  const categoryQuery = useCategory({
    categoryId,
    queryConfig: {
      enabled: !initialCategory,
    },
  });
  const category = initialCategory ?? categoryQuery.data?.data;

  const updateCategoryMutation = useUpdateCategory({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Cập nhật danh mục thành công",
        });
      },
    },
  });

  const treeData = React.useMemo(() => {
    const excluded = category
      ? collectSubtreeIds(category)
      : new Set<number>([categoryId]);
    return transformCategoriesToTreeData(categories, excluded);
  }, [categories, category, categoryId]);

  return (
    <FormDrawer
      isDone={updateCategoryMutation.isSuccess}
      triggerButton={
        compact ? (
          <Button
            size="sm"
            variant="ghost"
            className="size-7 p-0 text-muted-foreground hover:text-foreground"
            aria-label={`Chỉnh sửa danh mục ${category?.name ?? categoryId}`}
            title="Chỉnh sửa danh mục"
            onClick={(e) => e.stopPropagation()}
          >
            <Pen className="size-3.5" />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            icon={<Pen className="size-3.5" />}
          >
            Chỉnh sửa
          </Button>
        )
      }
      title={`Chỉnh sửa: ${category?.name ?? "Danh mục"}`}
      description="Đổi tên, mô tả hoặc di chuyển danh mục sang nhánh cha khác (để trống nếu muốn chuyển ra danh mục gốc)."
      submitButton={
        <Button
          form={formId}
          type="submit"
          size="sm"
          isLoading={updateCategoryMutation.isPending}
        >
          Lưu thay đổi
        </Button>
      }
    >
      <Form
        id={formId}
        onSubmit={(values) => {
          updateCategoryMutation.mutate({
            data: {
              name: values.name,
              description: values.description,
              parentId: values.parentId ? Number(values.parentId) : null,
            },
            categoryId,
          });
        }}
        options={{
          defaultValues: {
            name: category?.name ?? "",
            description: category?.description ?? "",
            parentId: category?.parent?.id
              ? (String(category.parent.id) as unknown as number)
              : null,
          },
        }}
        schema={updateCategoryInputSchema}
        className="space-y-4"
      >
        {({ register, formState }) => (
          <>
            <Input
              label="Tên danh mục"
              error={formState.errors["name"]}
              registration={register("name")}
            />
            <Textarea
              label="Mô tả danh mục"
              error={formState.errors["description"]}
              registration={register("description")}
            />
            <TreeSelect
              label="Danh mục cha"
              placeholder="Chọn danh mục cha (hoặc bỏ trống để làm danh mục gốc)..."
              error={formState.errors["parentId"]}
              registration={register("parentId")}
              data={treeData}
              loading={categoriesQuery.isLoading}
              multiple={false}
            />
          </>
        )}
      </Form>
    </FormDrawer>
  );
};
