import { FolderTree, Layers, Package, ArrowUpRight } from "lucide-react";
import * as React from "react";
import { useNavigate } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { paths } from "@/config/paths";
import { useProductsBySlug } from "@/features/products/api/get-products-by-slug";
import type { Category } from "@/types/api";
import { formatCurrency } from "@/utils/format";

import { useCategories } from "../../api/get-categories";
import { CreateCategory } from "../create-category";
import { DeleteCategory } from "../delete-category";
import { UpdateCategory } from "../update-category";
import { CategoriesListTree } from "./categories-left";

const findCategoryInTree = (
  items: Category[],
  id: number | null,
): Category | null => {
  if (!id) return null;
  for (const item of items) {
    if (item.id === id) return item;
    if (item.children?.length) {
      const found = findCategoryInTree(item.children, id);
      if (found) return found;
    }
  }
  return null;
};

export const CategoriesView = () => {
  const navigate = useNavigate();
  const categoriesQuery = useCategories({});
  const [selectedId, setSelectedId] = React.useState<number | null>(null);

  const categories = React.useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );

  const selectedCategory = React.useMemo(
    () => findCategoryInTree(categories, selectedId) ?? categories[0] ?? null,
    [categories, selectedId],
  );

  const productsInCatQuery = useProductsBySlug({
    slug: selectedCategory?.slug ?? "",
    queryConfig: {
      enabled: Boolean(selectedCategory?.slug),
    },
  });

  if (categoriesQuery.isLoading) {
    return (
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-5/6 ml-4" />
          <Skeleton className="h-10 w-5/6 ml-4" />
          <Skeleton className="h-10 w-full" />
        </div>
        <div className="lg:col-span-7 rounded-xl border border-border bg-card p-6 space-y-4">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  if (categoriesQuery.isError) {
    return (
      <ErrorState
        title="Không thể tải cây danh mục"
        onRetry={() => categoriesQuery.refetch()}
        isRetrying={categoriesQuery.isFetching}
      />
    );
  }

  const categoryProducts = productsInCatQuery.data?.data ?? [];

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      {/* Cột trái: Cây danh mục */}
      <div className="lg:col-span-5">
        <CategoriesListTree
          data={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => setSelectedId(cat.id)}
        />
      </div>

      {/* Cột phải: Chi tiết & Sản phẩm thuộc danh mục */}
      <div className="lg:col-span-7 space-y-5">
        {!selectedCategory ? (
          <EmptyState
            icon={FolderTree}
            title="Chọn một danh mục để xem thông tin"
            description="Nhấp vào bất kỳ danh mục nào ở cây bên trái để kiểm tra cấu trúc phân cấp và danh sách hàng hóa trực thuộc."
            action={<CreateCategory />}
          />
        ) : (
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-foreground">
                    {selectedCategory.name}
                  </h2>
                  <Badge variant="info" className="font-mono">
                    /{selectedCategory.slug}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {selectedCategory.description || "Chưa có mô tả cho danh mục này."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <CreateCategory
                  parent={{
                    id: selectedCategory.id,
                    name: selectedCategory.name,
                  }}
                />
                <UpdateCategory
                  categoryId={selectedCategory.id}
                  initialCategory={selectedCategory}
                />
                <DeleteCategory
                  category={selectedCategory}
                  onDeleted={() => setSelectedId(null)}
                />
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <span className="text-xs text-muted-foreground">Nhánh cha</span>
                <p className="mt-1 truncate text-sm font-semibold text-foreground">
                  {selectedCategory.parent?.name || "Danh mục gốc (Root)"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <span className="text-xs text-muted-foreground">Cấp độ phân nhánh</span>
                <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                  Cấp {(selectedCategory.depth ?? 0) + 1}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-muted/30 p-3">
                <span className="text-xs text-muted-foreground">Số nhánh con trực tiếp</span>
                <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                  {selectedCategory.children?.length ?? 0} nhánh
                </p>
              </div>
            </div>

            {/* Danh sách sản phẩm thuộc danh mục */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-primary" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Sản phẩm thuộc danh mục ({categoryProducts.length})
                  </h3>
                </div>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => navigate(paths.app.product.getHref())}
                >
                  Quản lý sản phẩm <ArrowUpRight className="ml-1 size-3.5" />
                </Button>
              </div>

              {productsInCatQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : categoryProducts.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                  <Package className="mx-auto size-7 text-muted-foreground" aria-hidden="true" />
                  <p className="mt-2 text-xs font-medium text-foreground">
                    Chưa có sản phẩm nào gắn với "{selectedCategory.name}"
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Bạn có thể gán danh mục này khi tạo hoặc cập nhật sản phẩm.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
                  {categoryProducts.map((prod) => {
                    const baseUnit =
                      prod.productUnits?.find((u) => u.isBaseUnit) ??
                      prod.productUnits?.[0];
                    return (
                      <div
                        key={prod.id}
                        className="flex items-center justify-between gap-3 bg-card px-3.5 py-2.5 text-sm transition-colors hover:bg-muted/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {prod.name}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {prod.sku}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-xs font-semibold text-foreground tabular-nums">
                            {baseUnit ? formatCurrency(baseUnit.price) : "—"}
                          </p>
                          {baseUnit?.unit?.name && (
                            <p className="text-[11px] text-muted-foreground">
                              / {baseUnit.unit.name}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
