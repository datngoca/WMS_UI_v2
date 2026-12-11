import { ContentLayout } from "@/components/layouts";
import { CreateUnit } from "@/features/units/components/creat-unit";
import { UnitsList } from "@/features/units/components/units-list";

const UnitRoute = () => {
  return (
    <ContentLayout
      title="Đơn vị tính"
      description="Quản lý danh mục đơn vị đo lường cơ sở và quy cách đóng gói hàng hóa trong kho"
      actions={<CreateUnit />}
    >
      <UnitsList />
    </ContentLayout>
  );
};

export default UnitRoute;
