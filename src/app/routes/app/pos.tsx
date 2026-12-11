import { ContentLayout } from "@/components/layouts";
import { PosView } from "@/features/pos/components";

const PosRoute = () => {
  return (
    <ContentLayout
      title="Điểm bán hàng (POS)"
      description="Bán hàng tại quầy: chọn hàng, thu tiền và in hóa đơn — tồn kho tự động trừ sau mỗi đơn."
      hideTitleOnMobile
      noPadding
    >
      <PosView />
    </ContentLayout>
  );
};
export default PosRoute;
