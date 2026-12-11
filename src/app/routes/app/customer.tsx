import { ContentLayout } from "@/components/layouts";
import { CreateCustomer } from "@/features/customers/components/customer-drawers";
import { CustomersList } from "@/features/customers/components/customers-list";

const CustomerRoute = () => {
  return (
    <ContentLayout
      title="Khách hàng & Đối tác"
      description="Quản lý danh bạ khách hàng, thông tin liên hệ và thống kê lịch sử mua hàng tích lũy"
      actions={<CreateCustomer />}
    >
      <CustomersList />
    </ContentLayout>
  );
};

export default CustomerRoute;
