import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import type { Category } from "@/types/api";
import { useDeleteCategory } from "../api/delete-category";

type DeleteCategoryProps = {
  category: Category;
  compact?: boolean;
  onDeleted?: () => void;
};

export const DeleteCategory = ({
  category,
  compact = false,
  onDeleted,
}: DeleteCategoryProps) => {
  const { addNotification } = useNotifications();
  const hasChildren = Array.isArray(category.children) && category.children.length > 0;

  const deleteMutation = useDeleteCategory({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa danh mục",
        });
        onDeleted?.();
      },
    },
  });

  if (hasChildren) {
    return compact ? (
      <Button
        size="sm"
        variant="ghost"
        disabled
        className="size-7 p-0 opacity-40"
        aria-label="Không thể xóa danh mục đang chứa danh mục con"
        title="Cần xóa hoặc chuyển các danh mục con trước khi xóa danh mục này"
      >
        <Trash2 className="size-3.5" />
      </Button>
    ) : (
      <Button
        size="sm"
        variant="outline"
        disabled
        icon={<Trash2 className="size-3.5" />}
        title="Không thể xóa danh mục đang có nhánh con"
      >
        Đang chứa nhánh con
      </Button>
    );
  }

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteMutation.isSuccess}
      title="Xóa danh mục"
      body={`Bạn có chắc chắn muốn xóa danh mục "${category.name}"? Hành động này không thể hoàn tác.`}
      triggerButton={
        compact ? (
          <Button
            size="sm"
            variant="ghost"
            className="size-7 p-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Xóa danh mục ${category.name}`}
            title="Xóa danh mục"
            onClick={(e) => e.stopPropagation()}
          >
            <Trash2 className="size-3.5" />
          </Button>
        ) : (
          <Button
            size="sm"
            variant="outline"
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            icon={<Trash2 className="size-3.5" />}
          >
            Xóa danh mục
          </Button>
        )
      }
      confirmButton={
        <Button
          size="sm"
          variant="destructive"
          type="button"
          isLoading={deleteMutation.isPending}
          onClick={() => deleteMutation.mutate({ categoryId: category.id })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};
