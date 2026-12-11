import {
  ArrowLeft,
  ArrowUpRight,
  FolderTree,
  Layers,
  Package,
} from "lucide-react";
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
import { cn } from "@/utils/cn";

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
  const [mobilePanel, setMobilePanel] = React.useState<"tree" | "detail">(
    "tree",
  );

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
          <Skeleton className="h-24 w-full" />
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

  const productCount = productsInCatQuery.data?.data?.length ?? 0;

  const handleSelectCategory = (cat: Category) => {
    setSelectedId(cat.id);
    setMobilePanel("detail");
  };

  return (
    <div className="space-y-4">
      {/* Thanh chuyển tab riêng cho điện thoại (< lg) */}
      <div
        role="tablist"
        aria-label="Chế độ xem danh mục trên điện thoại"
        className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-muted/40 p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobilePanel === "tree"}
          onClick={() => setMobilePanel("tree")}
          className={cn(
            "flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors",
            mobilePanel === "tree"
              ? "bg-card text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <FolderTree className="size-3.5" />
          <span>Cây danh mục</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobilePanel === "detail"}
          onClick={() => setMobilePanel("detail")}
          className={cn(
            "flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors",
            mobilePanel === "detail"
              ? "bg-card text-foreground shadow-2xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Layers className="size-3.5" />
          <span className="max-w-[130px] truncate">
            {selectedCategory ? selectedCategory.name : "Chi tiết"}
          </span>
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
        {/* Cột trái: Cây danh mục */}
        <div
          className={cn(
            "min-w-0 lg:col-span-5",
            mobilePanel === "detail" && "hidden lg:block",
          )}
        >
          <CategoriesListTree
            data={categories}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
          />
        </div>

        {/* Cột phải: Thông tin chi tiết danh mục */}
        <div
          className={cn(
            "min-w-0 space-y-4 lg:col-span-7",
            mobilePanel === "tree" && "hidden lg:block",
          )}
        >
          {/* Nút quay lại cây danh mục trên điện thoại */}
          <div className="lg:hidden">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setMobilePanel("tree")}
            >
              <ArrowLeft className="size-3.5" />
              Quay lại cây danh mục
            </Button>
          </div>

          {!selectedCategory ? (
            <EmptyState
              icon={FolderTree}
              title="Chọn một danh mục để xem thông tin"
              description="Nhấp vào bất kỳ danh mục nào ở cây danh mục để xem cấu trúc phân cấp và thao tác quản lý."
              action={<CreateCategory />}
            />
          ) : (
            <div className="space-y-5 overflow-hidden rounded-xl border border-border bg-card p-4 shadow-2xs sm:p-6">
              {/* Header danh mục */}
              <div className="space-y-3 border-b border-border pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold leading-snug text-foreground break-words">
                    {selectedCategory.name}
                  </h2>
                  <Badge
                    variant="info"
                    className="max-w-full truncate font-mono text-[11px]"
                    title={`/${selectedCategory.slug}`}
                  >
                    /{selectedCategory.slug}
                  </Badge>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {selectedCategory.description ||
                    "Chưa có mô tả cho danh mục này."}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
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
                    onDeleted={() => {
                      setSelectedId(null);
                      setMobilePanel("tree");
                    }}
                  />
                </div>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                <div className="col-span-2 rounded-lg border border-border bg-muted/30 p-3 sm:col-span-1 sm:p-3.5">
                  <span className="text-xs text-muted-foreground">Nhánh cha</span>
                  <p className="mt-1 truncate text-sm font-semibold text-foreground">
                    {selectedCategory.parent?.name || "Danh mục gốc (Root)"}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-3.5">
                  <span className="text-xs text-muted-foreground">
                    Cấp độ
                  </span>
                  <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                    Cấp {(selectedCategory.depth ?? 0) + 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-muted/30 p-3 sm:p-3.5">
                  <span className="text-xs text-muted-foreground">
                    Nhánh con
                  </span>
                  <p className="mt-1 font-mono text-sm font-semibold text-foreground">
                    {selectedCategory.children?.length ?? 0} nhánh
                  </p>
                </div>
              </div>

              {/* Danh sách nhánh con trực tiếp (nếu có) */}
              {selectedCategory.children && selectedCategory.children.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Layers className="size-4 text-primary" aria-hidden="true" />
                    <h3 className="font-display text-sm font-bold text-foreground">
                      Danh mục con trực tiếp ({selectedCategory.children.length})
                    </h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {selectedCategory.children.map((child) => (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => handleSelectCategory(child)}
                        className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-muted/25 px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
                      >
                        <span className="truncate">{child.name}</span>
                        <span className="hidden font-mono text-[11px] text-muted-foreground sm:inline">
                          /{child.slug}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Tóm tắt số lượng sản phẩm */}
              <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/25 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Package className="size-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      Sản phẩm thuộc danh mục
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {productsInCatQuery.isLoading ? (
                        "Đang đếm số lượng hàng hóa..."
                      ) : (
                        <>
                          Hiện có{" "}
                          <span className="font-mono font-bold text-foreground">
                            {productCount}
                          </span>{" "}
                          sản phẩm đang gắn với nhánh này
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full shrink-0 justify-center sm:w-auto"
                  onClick={() => navigate(paths.app.product.getHref())}
                >
                  Xem tại Quản lý sản phẩm
                  <ArrowUpRight className="ml-1.5 size-3.5" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
