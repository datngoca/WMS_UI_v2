import { ContentLayout } from "@/components/layouts";
import { CategoriesView } from "@/features/categories/components/categories-view/categories-view";
import { CreateCategory } from "@/features/categories/components/create-category";

const CategoryRoute = () => {
  return (
    <ContentLayout
      title="Danh mục sản phẩm"
      description="Tổ chức cây phân nhóm ngành hàng đa cấp và tra cứu sản phẩm thuộc từng nhánh"
      actions={<CreateCategory />}
    >
      <CategoriesView />
    </ContentLayout>
  );
};

export default CategoryRoute;
