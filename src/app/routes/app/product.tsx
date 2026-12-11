import { ContentLayout } from "@/components/layouts";
import { CreateProduct } from "@/features/products/components/product-form-drawer";
import { ProductList } from "@/features/products/components/products-list";

const ProductRoute = () => {
  return (
    <ContentLayout
      title="Sản phẩm & Quy cách"
      description="Quản lý danh mục hàng hóa, tự động sinh mã SKU, mã vạch và quy đổi đa đơn vị tính"
      actions={<CreateProduct />}
    >
      <ProductList />
    </ContentLayout>
  );
};

export default ProductRoute;
