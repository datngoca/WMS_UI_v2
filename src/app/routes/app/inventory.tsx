import { ContentLayout } from "@/components/layouts";
import { InventoryView } from "@/features/inventory/components/inventory-view";
import { StockMovementDrawer } from "@/features/inventory/components/stock-movement-drawer";

const InventoryRoute = () => {
  return (
    <ContentLayout
      title="Tồn kho Nhập / Xuất"
      description="Theo dõi số lượng tồn thực tế theo từng mã SKU và lập phiếu nhập/xuất kho tức thời"
      actions={
        <>
          <StockMovementDrawer mode="outbound" />
          <StockMovementDrawer mode="inbound" />
        </>
      }
    >
      <InventoryView />
    </ContentLayout>
  );
};

export default InventoryRoute;
