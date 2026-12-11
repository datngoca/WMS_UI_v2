import { ChevronsDownUp, ChevronsUpDown, FolderTree } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { type Category } from "@/types/api";
import { CreateCategory } from "../create-category";
import { CategoryListNode } from "./categories-node";

const getAllCategoryIds = (categories: Category[]): number[] => {
  let ids: number[] = [];
  for (const cat of categories) {
    ids.push(cat.id);
    if (cat.children && cat.children.length > 0) {
      ids = ids.concat(getAllCategoryIds(cat.children));
    }
  }
  return ids;
};

const filterCategoryTree = (
  categories: Category[],
  keyword: string,
): Category[] => {
  const q = keyword.trim().toLowerCase();
  if (!q) return categories;

  const result: Category[] = [];
  for (const cat of categories) {
    const filteredChildren = filterCategoryTree(cat.children ?? [], q);
    const matchesSelf =
      cat.name.toLowerCase().includes(q) ||
      cat.slug?.toLowerCase().includes(q) ||
      cat.description?.toLowerCase().includes(q);
    if (matchesSelf || filteredChildren.length > 0) {
      result.push({
        ...cat,
        children: filteredChildren,
      });
    }
  }
  return result;
};

type CategoriesListTreeProps = {
  data: Category[];
  selectedCategory?: Category | null;
  onSelectCategory?: (category: Category) => void;
};

export const CategoriesListTree = ({
  data,
  selectedCategory,
  onSelectCategory,
}: CategoriesListTreeProps) => {
  const [keyword, setKeyword] = React.useState("");
  const [collapsedIds, setCollapsedIds] = React.useState<Set<number>>(
    () => new Set(),
  );

  const allIds = React.useMemo(() => getAllCategoryIds(data), [data]);

  const expandedIds = React.useMemo(() => {
    const set = new Set<number>();
    for (const id of allIds) {
      if (!collapsedIds.has(id)) {
        set.add(id);
      }
    }
    return set;
  }, [allIds, collapsedIds]);

  const filteredTree = React.useMemo(
    () => filterCategoryTree(data, keyword),
    [data, keyword],
  );

  const handleExpandAll = () => {
    setCollapsedIds(new Set());
  };

  const handleCollapseAll = () => {
    setCollapsedIds(new Set(allIds));
  };

  const handleToggleExpand = (id: number) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <section
      className="flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs"
      aria-label="Cây danh mục sản phẩm"
    >
      <div className="space-y-3 border-b border-border p-3.5 sm:p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-foreground">
              Cây phân cấp ngành hàng
            </h2>
            <p className="text-xs text-muted-foreground">
              Chạm vào một nhánh để xem chi tiết &amp; thao tác
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              className="h-8 flex-1 px-2.5 text-xs sm:h-7 sm:flex-none sm:px-2"
              onClick={handleExpandAll}
              title="Mở rộng toàn bộ cây"
            >
              <ChevronsUpDown className="mr-1 size-3.5" />
              Mở hết
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="h-8 flex-1 px-2.5 text-xs sm:h-7 sm:flex-none sm:px-2"
              onClick={handleCollapseAll}
              title="Thu gọn toàn bộ cây"
            >
              <ChevronsDownUp className="mr-1 size-3.5" />
              Thu gọn
            </Button>
          </div>
        </div>

        <SearchInput
          value={keyword}
          onChange={setKeyword}
          placeholder="Lọc nhanh tên danh mục..."
          className="sm:max-w-none"
        />
      </div>

      <div className="max-h-[58dvh] flex-1 overflow-y-auto p-2.5 sm:p-3 lg:max-h-[calc(100dvh-290px)]">
        {filteredTree.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title={
              keyword
                ? "Không tìm thấy nhánh danh mục"
                : "Chưa có danh mục nào"
            }
            description={
              keyword
                ? `Không có danh mục nào khớp với "${keyword}".`
                : "Hãy khởi tạo danh mục gốc đầu tiên để phân nhóm sản phẩm trong kho."
            }
            isFiltered={!!keyword}
            onResetFilter={() => setKeyword("")}
            action={!keyword ? <CreateCategory /> : undefined}
            className="border-none py-10"
          />
        ) : (
          <CategoryListNode
            categories={filteredTree}
            selectedId={selectedCategory?.id}
            expandedIds={expandedIds}
            onSelect={onSelectCategory}
            onToggleExpand={handleToggleExpand}
          />
        )}
      </div>

      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-3">
        <CreateCategory />
        <span className="font-mono text-[11px] text-muted-foreground">
          {getAllCategoryIds(data).length} danh mục
        </span>
      </div>
    </section>
  );
};
