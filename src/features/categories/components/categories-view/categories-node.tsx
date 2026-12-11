import { ChevronDown, ChevronRight, Folder, FolderOpen } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { type Category } from "@/types/api";
import { cn } from "@/utils/cn";
import { CreateCategory } from "../create-category";
import { DeleteCategory } from "../delete-category";
import { UpdateCategory } from "../update-category";

export type CategoryNodeProps = {
  category: Category;
  level?: number;
  selectedId?: number | null;
  expandedIds?: Set<number>;
  onSelect?: (category: Category) => void;
  onToggleExpand?: (id: number) => void;
};

export type CategoryListNodeProps = {
  categories: Category[];
  level?: number;
  selectedId?: number | null;
  expandedIds?: Set<number>;
  onSelect?: (category: Category) => void;
  onToggleExpand?: (id: number) => void;
};

export const CategoryNode = ({
  category,
  level = 0,
  selectedId,
  expandedIds,
  onSelect,
  onToggleExpand,
}: CategoryNodeProps) => {
  const [localIsOpen, setLocalIsOpen] = React.useState(true);
  const isControlled = expandedIds !== undefined;
  const isOpen = isControlled ? expandedIds.has(category.id) : localIsOpen;

  const isSelected = selectedId === category.id;
  const hasChildren =
    Array.isArray(category.children) && category.children.length > 0;

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleExpand) {
      onToggleExpand(category.id);
    } else {
      setLocalIsOpen((prev) => !prev);
    }
  };

  const handleSelect = () => {
    onSelect?.(category);
  };

  const FolderIcon = hasChildren && isOpen ? FolderOpen : Folder;

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleSelect();
          }
        }}
        className={cn(
          "group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isSelected
            ? "bg-accent text-accent-foreground ring-1 ring-primary/30"
            : "hover:bg-muted/60 text-foreground",
        )}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          {hasChildren ? (
            <button
              aria-label={isOpen ? "Thu gọn nhánh" : "Mở rộng nhánh"}
              className="flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              onClick={handleToggle}
              type="button"
            >
              {isOpen ? (
                <ChevronDown className="size-3.5" />
              ) : (
                <ChevronRight className="size-3.5" />
              )}
            </button>
          ) : (
            <span className="size-5 shrink-0" aria-hidden="true" />
          )}

          <FolderIcon
            className={cn(
              "size-4 shrink-0",
              isSelected
                ? "text-primary"
                : level === 0
                  ? "text-primary/80"
                  : "text-muted-foreground",
            )}
            aria-hidden="true"
          />

          <span
            className={cn(
              "truncate text-xs",
              isSelected
                ? "font-bold text-foreground"
                : level === 0
                  ? "font-semibold"
                  : "font-medium",
            )}
            title={category.name}
          >
            {category.name}
          </span>

          {hasChildren && (
            <Badge
              variant="neutral"
              className="ml-1 px-1.5 py-0 font-mono text-[10px]"
            >
              {category.children.length}
            </Badge>
          )}
        </div>

        <div
          className="flex shrink-0 items-center gap-0.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <CreateCategory
            compact
            parent={{ id: category.id, name: category.name }}
          />
          <UpdateCategory
            compact
            categoryId={category.id}
            initialCategory={category}
          />
          <DeleteCategory compact category={category} />
        </div>
      </div>

      {hasChildren && isOpen && (
        <div className="ml-4 mt-1 space-y-1 border-l border-border pl-2.5">
          <CategoryListNode
            categories={category.children}
            level={level + 1}
            selectedId={selectedId}
            expandedIds={expandedIds}
            onSelect={onSelect}
            onToggleExpand={onToggleExpand}
          />
        </div>
      )}
    </div>
  );
};

export const CategoryListNode = ({
  categories,
  level = 0,
  selectedId,
  expandedIds,
  onSelect,
  onToggleExpand,
}: CategoryListNodeProps) => {
  if (!categories || categories.length === 0) return null;

  return (
    <>
      {categories.map((category) => (
        <div key={category.id} className={level === 0 ? "py-0.5" : ""}>
          <CategoryNode
            category={category}
            level={level}
            selectedId={selectedId}
            expandedIds={expandedIds}
            onSelect={onSelect}
            onToggleExpand={onToggleExpand}
          />
        </div>
      ))}
    </>
  );
};
