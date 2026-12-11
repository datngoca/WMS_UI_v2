import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";
import { useDeleteProduct } from "../api/delete-product";

export const DeleteProduct = ({
  productId,
  productName,
}: {
  productId: number;
  productName: string;
}) => {
  const { addNotification } = useNotifications();
  const deleteMutation = useDeleteProduct({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa sản phẩm",
        });
      },
    },
  });

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteMutation.isSuccess}
      title="Xóa sản phẩm"
      body={`Bạn có chắc chắn muốn xóa sản phẩm "${productName}"? Dữ liệu sản phẩm sẽ bị gỡ khỏi danh mục hàng hóa.`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Xóa sản phẩm ${productName}`}
          title="Xóa sản phẩm"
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
          onClick={() => deleteMutation.mutate({ productId })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};
