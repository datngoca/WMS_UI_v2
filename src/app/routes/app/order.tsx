import { ContentLayout } from "@/components/layouts";
import { CreateOrderDrawer } from "@/features/orders/components/order-drawers";
import { OrdersList } from "@/features/orders/components/orders-list";

const OrderRoute = () => {
  return (
    <ContentLayout
      title="Đơn hàng & Xuất bán"
      description="Tạo đơn bán hàng POS tự động trừ kho, tra cứu hóa đơn và hủy đơn hoàn tồn kho"
      actions={<CreateOrderDrawer />}
    >
      <OrdersList />
    </ContentLayout>
  );
};

export default OrderRoute;
