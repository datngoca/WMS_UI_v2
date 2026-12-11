import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog";
import { useNotifications } from "@/components/ui/notifications";

import { useDeleteUnit } from "../api/delete-unit";

type DeleteUnitProps = {
  unitId: number;
  unitName?: string;
};

export const DeleteUnit = ({ unitId, unitName }: DeleteUnitProps) => {
  const { addNotification } = useNotifications();
  const deleteUnitMutation = useDeleteUnit({
    mutationConfig: {
      onSuccess: (res) => {
        addNotification({
          type: "success",
          title: res.message || "Đã xóa đơn vị tính",
        });
      },
    },
  });

  return (
    <ConfirmationDialog
      icon="danger"
      isDone={deleteUnitMutation.isSuccess}
      title="Xóa đơn vị tính"
      body={`Bạn có chắc chắn muốn xóa đơn vị "${unitName || `#${unitId}`}"? Các sản phẩm đang gắn với đơn vị này có thể bị ảnh hưởng.`}
      triggerButton={
        <Button
          size="sm"
          variant="outline"
          className="size-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Xóa đơn vị ${unitName || unitId}`}
          title="Xóa"
        >
          <Trash2 className="size-3.5" />
        </Button>
      }
      confirmButton={
        <Button
          size="sm"
          isLoading={deleteUnitMutation.isPending}
          type="button"
          variant="destructive"
          onClick={() => deleteUnitMutation.mutate({ unitId })}
        >
          Xác nhận xóa
        </Button>
      }
    />
  );
};
