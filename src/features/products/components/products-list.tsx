import {
  Barcode,
  Layers,
  LayoutGrid,
  List,
  Package,
  Pen,
  Tag,
} from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { useCategories } from "@/features/categories/api/get-categories";
import type { Category, Product } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency } from "@/utils/format";

import { useProducts } from "../api/get-products";
import { useProductsBySlug } from "../api/get-products-by-slug";
import { DeleteProduct } from "./delete-product";
import { ProductDetailDrawer } from "./product-detail-drawer";
import { CreateProduct, UpdateProductDrawer } from "./product-form-drawer";

const flattenCategories = (
  items: Category[] = [],
  prefix = "",
): { slug: string; label: string }[] => {
  let out: { slug: string; label: string }[] = [];
  for (const c of items) {
    const label = prefix ? `${prefix} / ${c.name}` : c.name;
    out.push({ slug: c.slug, label });
    if (c.children?.length) {
      out = out.concat(flattenCategories(c.children, label));
    }
  }
  return out;
};

const getBaseUnit = (product: Product) =>
  product.productUnits?.find((u) => u.isBaseUnit) ?? product.productUnits?.[0];

export const ProductList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);

  const [keyword, setKeyword] = React.useState("");
  const deferredKeyword = React.useDeferredValue(keyword);
  const [selectedSlug, setSelectedSlug] = React.useState("");
  const [pageSize, setPageSize] = React.useState(20);
  const [manualViewMode, setManualViewMode] = React.useState<
    "table" | "grid" | null
  >(null);
  const [isMobileViewport, setIsMobileViewport] = React.useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(max-width: 767px)").matches
      : false,
  );
  const [editingProduct, setEditingProduct] = React.useState<Product | null>(
    null,
  );

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const viewMode: "table" | "grid" =
    manualViewMode ?? (isMobileViewport ? "grid" : "table");

  const categoriesQuery = useCategories({});
  const flatCategories = React.useMemo(
    () => flattenCategories(categoriesQuery.data?.data ?? []),
    [categoriesQuery.data],
  );

  const allProductsQuery = useProducts({
    page,
    size: pageSize,
    queryConfig: { enabled: !selectedSlug },
  });

  const byCategoryQuery = useProductsBySlug({
    slug: selectedSlug,
    queryConfig: { enabled: Boolean(selectedSlug) },
  });

  const isError = selectedSlug
    ? byCategoryQuery.isError
    : allProductsQuery.isError;
  const isLoading = selectedSlug
    ? byCategoryQuery.isLoading
    : allProductsQuery.isLoading;

  const rawProducts = React.useMemo(
    () =>
      selectedSlug
        ? (byCategoryQuery.data?.data ?? [])
        : (allProductsQuery.data?.data ?? []),
    [selectedSlug, byCategoryQuery.data, allProductsQuery.data],
  );
  const meta = !selectedSlug ? allProductsQuery.data?.meta : undefined;

  const filteredProducts = React.useMemo(() => {
    const q = deferredKeyword.trim().toLowerCase();
    if (!q) return rawProducts;
    return rawProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.variantGroup?.toLowerCase().includes(q) ||
        p.variantLabel?.toLowerCase().includes(q) ||
        p.productUnits?.some((u) => u.barcode?.toLowerCase().includes(q)),
    );
  }, [rawProducts, deferredKeyword]);

  const handleResetFilters = () => {
    setKeyword("");
    setSelectedSlug("");
  };

  if (isError) {
    return (
      <ErrorState
        title="Không thể tải danh sách sản phẩm"
        onRetry={() =>
          selectedSlug ? byCategoryQuery.refetch() : allProductsQuery.refetch()
        }
        isRetrying={
          selectedSlug
            ? byCategoryQuery.isFetching
            : allProductsQuery.isFetching
        }
      />
    );
  }

  const isFiltered = Boolean(keyword || selectedSlug);
  const totalPages = meta ? Math.ceil(meta.total / meta.size) : 1;

  return (
    <div className="space-y-4">
      {/* Toolbar: Tìm kiếm, Lọc danh mục, Số dòng/trang, Chuyển chế độ Bảng/Thẻ */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput
            value={keyword}
            onChange={setKeyword}
            placeholder="Tìm tên, SKU, Barcode hoặc nhóm phân loại..."
            ariaLabel="Tìm kiếm sản phẩm"
          />

          <select
            aria-label="Lọc theo danh mục ngành hàng"
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-xs"
          >
            <option value="">Tất cả danh mục</option>
            {flatCategories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-end">
          <p className="text-xs text-muted-foreground">
            Hiển thị{" "}
            <span className="font-mono font-semibold text-foreground">
              {filteredProducts.length}
            </span>
            {meta ? (
              <>
                {" / "}
                <span className="font-mono font-semibold text-foreground">
                  {meta.total}
                </span>
              </>
            ) : null}{" "}
            SP
          </p>

          {!selectedSlug && (
            <select
              aria-label="Số sản phẩm mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setSearchParams((prev) => {
                  const next = new URLSearchParams(prev);
                  next.set("page", "1");
                  return next;
                });
              }}
              className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          )}

          {/* Chuyển đổi Bảng / Lưới thẻ (Mobile tự mặc định Lưới 2 cột, Máy tính mặc định Bảng) */}
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setManualViewMode("table")}
              aria-label="Xem dạng bảng"
              aria-pressed={viewMode === "table"}
              className={cn(
                "flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
                viewMode === "table"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <List className="size-3.5" />
              <span className="hidden sm:inline">Bảng</span>
            </button>
            <button
              type="button"
              onClick={() => setManualViewMode("grid")}
              aria-label="Xem dạng lưới thẻ"
              aria-pressed={viewMode === "grid"}
              className={cn(
                "flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors",
                viewMode === "grid"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <LayoutGrid className="size-3.5" />
              <span className="hidden sm:inline">Lưới</span>
            </button>
          </div>
        </div>
      </div>

      {/* Chế độ hiển thị: BẢNG */}
      {viewMode === "table" ? (
        <Table
          mobileLayout="table"
          isLoading={isLoading}
          data={filteredProducts}
          emptyState={{
            icon: Package,
            title: isFiltered
              ? "Không tìm thấy sản phẩm phù hợp"
              : "Kho chưa có sản phẩm nào",
            description: isFiltered
              ? "Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác."
              : "Thêm sản phẩm đầu tiên để bắt đầu quản lý tồn kho và tạo đơn bán hàng.",
            isFiltered,
            onResetFilter: handleResetFilters,
            action: !isFiltered ? <CreateProduct /> : undefined,
          }}
          columns={[
            {
              title: "Sản phẩm & Phân loại",
              field: "name",
              Cell({ entry }) {
                const baseUnit = getBaseUnit(entry);
                const imgSrc = baseUnit?.imageUrl || entry.imageUrl;
                return (
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-muted/40">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={entry.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="size-4.5 text-muted-foreground" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p
                          className="max-w-[280px] truncate font-semibold text-foreground sm:max-w-md"
                          title={entry.name}
                        >
                          {entry.name}
                        </p>
                        {entry.variantLabel && (
                          <Badge
                            variant="outline"
                            className="border-primary/35 bg-primary/8 px-1.5 py-0 text-[10px] text-primary"
                          >
                            {entry.variantLabel}
                          </Badge>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                        <span>{entry.sku}</span>
                        {baseUnit?.barcode && baseUnit.barcode !== entry.sku && (
                          <>
                            <span className="text-border">•</span>
                            <span className="inline-flex items-center gap-1">
                              <Barcode className="size-3" />
                              {baseUnit.barcode}
                            </span>
                          </>
                        )}
                        {entry.variantGroup && (
                          <>
                            <span className="text-border">•</span>
                            <span className="inline-flex items-center gap-1 text-primary/80">
                              <Layers className="size-3" />
                              {entry.variantGroup}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              },
            },
            {
              title: "Danh mục",
              field: "categories",
              Cell({ entry }) {
                if (!entry.categories?.length) {
                  return (
                    <span className="text-xs text-muted-foreground">—</span>
                  );
                }
                return (
                  <div className="flex flex-wrap gap-1">
                    {entry.categories.slice(0, 2).map((cat) => (
                      <Badge key={cat.id} variant="neutral">
                        {cat.name}
                      </Badge>
                    ))}
                    {entry.categories.length > 2 && (
                      <Badge variant="outline" className="font-mono">
                        +{entry.categories.length - 2}
                      </Badge>
                    )}
                  </div>
                );
              },
            },
            {
              title: "Đơn vị & Quy đổi",
              field: "productUnits",
              Cell({ entry }) {
                const units = entry.productUnits ?? [];
                if (!units.length) {
                  return (
                    <span className="text-xs text-muted-foreground">
                      Chưa gắn ĐVT
                    </span>
                  );
                }
                const baseUnit = getBaseUnit(entry);
                return (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="success" className="font-mono">
                      {baseUnit?.unit?.name || baseUnit?.unit?.code}
                    </Badge>
                    {units.length > 1 && (
                      <Badge variant="outline" className="font-mono">
                        +{units.length - 1} quy đổi
                      </Badge>
                    )}
                  </div>
                );
              },
            },
            {
              title: "Giá bán",
              field: "id",
              className: "text-right",
              Cell({ entry }) {
                const baseUnit = getBaseUnit(entry);
                return (
                  <div className="text-right font-mono tabular-nums">
                    <span className="font-bold text-primary">
                      {baseUnit ? formatCurrency(baseUnit.price) : "—"}
                    </span>
                    {baseUnit?.unit?.name && (
                      <span className="block text-[10px] text-muted-foreground">
                        / {baseUnit.unit.name}
                      </span>
                    )}
                  </div>
                );
              },
            },
            {
              title: "Thao tác",
              field: "id",
              className: "w-36 text-right",
              Cell({ entry }) {
                return (
                  <div className="flex items-center justify-end gap-1.5">
                    <ProductDetailDrawer product={entry} />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="size-8 p-0"
                      aria-label={`Chỉnh sửa sản phẩm ${entry.name}`}
                      title="Chỉnh sửa"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingProduct(entry);
                      }}
                    >
                      <Pen className="size-3.5" />
                    </Button>
                    <DeleteProduct
                      productId={entry.id}
                      productName={entry.name}
                    />
                  </div>
                );
              },
            },
          ]}
          pagination={
            meta && !keyword && !selectedSlug
              ? {
                  totalPages,
                  currentPage: meta.page,
                  rootUrl: paths.app.product.getHref(),
                  totalItems: meta.total,
                }
              : undefined
          }
        />
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="space-y-2.5 rounded-xl border border-border bg-card p-2.5 sm:p-3.5"
            >
              <Skeleton className="aspect-square w-full rounded-lg sm:aspect-[16/10]" />
              <Skeleton className="h-3.5 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title={
            isFiltered
              ? "Không tìm thấy sản phẩm phù hợp"
              : "Kho chưa có sản phẩm nào"
          }
          description={
            isFiltered
              ? "Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác."
              : "Thêm sản phẩm đầu tiên để bắt đầu quản lý tồn kho."
          }
          isFiltered={isFiltered}
          onResetFilter={handleResetFilters}
          action={!isFiltered ? <CreateProduct /> : undefined}
        />
      ) : (
        /* Chế độ hiển thị: LƯỚI GỌN (2 cột nhỏ gọn trên điện thoại, 3–4 cột trên tablet/desktop) */
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
            {filteredProducts.map((entry) => {
              const baseUnit = getBaseUnit(entry);
              const imgSrc = baseUnit?.imageUrl || entry.imageUrl;
              const unitsCount = entry.productUnits?.length ?? 0;

              return (
                <article
                  key={entry.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs transition-all hover:border-primary/40 hover:shadow-md"
                >
                  {imgSrc ? (
                    <div className="relative aspect-square w-full overflow-hidden bg-muted/40 sm:aspect-[16/10]">
                      <img
                        src={imgSrc}
                        alt={entry.name}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {entry.variantLabel && (
                        <Badge
                          variant="default"
                          className="absolute left-1.5 top-1.5 max-w-[85%] truncate bg-background/90 px-1.5 py-0 text-[10px] text-foreground backdrop-blur-xs sm:left-2.5 sm:top-2.5"
                        >
                          {entry.variantLabel}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1.5 border-b border-border/60 bg-muted/25 px-2.5 py-2 sm:px-3.5 sm:py-2.5">
                      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary sm:size-8">
                          <Package className="size-3.5 sm:size-4" />
                        </span>
                        <span className="truncate font-mono text-[10px] font-semibold text-foreground sm:text-[11px]">
                          {entry.sku}
                        </span>
                      </div>
                      {entry.variantLabel && (
                        <Badge
                          variant="outline"
                          className="max-w-[70px] truncate px-1 py-0 text-[9px] sm:max-w-none sm:text-[10px]"
                        >
                          {entry.variantLabel}
                        </Badge>
                      )}
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
                    <div className="mb-1 flex items-center gap-1 text-[10px] text-muted-foreground sm:text-[11px]">
                      <Tag className="size-2.5 shrink-0 sm:size-3" />
                      <span className="truncate">
                        {entry.categories?.[0]?.name || "Chưa phân loại"}
                      </span>
                    </div>

                    <h3
                      className="line-clamp-2 font-display text-xs font-bold leading-snug text-foreground sm:text-sm"
                      title={entry.name}
                    >
                      {entry.name}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-1">
                      {imgSrc && (
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {entry.sku}
                        </span>
                      )}
                      {entry.variantGroup && (
                        <span className="inline-flex max-w-full items-center gap-0.5 truncate rounded bg-primary/10 px-1 py-0.5 font-mono text-[9px] font-medium text-primary sm:text-[10px]">
                          <Layers className="size-2.5 shrink-0" />
                          <span className="truncate">{entry.variantGroup}</span>
                        </span>
                      )}
                    </div>

                    <div className="mt-auto pt-2.5 sm:pt-3">
                      <div className="flex items-baseline justify-between gap-1 border-t border-border/60 pt-2">
                        <div className="min-w-0 truncate">
                          <span className="font-mono text-sm font-extrabold text-primary tabular-nums sm:text-base">
                            {baseUnit ? formatCurrency(baseUnit.price) : "—"}
                          </span>
                          {baseUnit?.unit?.name && (
                            <span className="ml-0.5 text-[10px] text-muted-foreground sm:text-[11px]">
                              /{baseUnit.unit.name}
                            </span>
                          )}
                        </div>
                        {unitsCount > 1 && (
                          <Badge
                            variant="outline"
                            className="shrink-0 px-1 py-0 font-mono text-[9px] sm:px-1.5 sm:text-[10px]"
                          >
                            {unitsCount} ĐVT
                          </Badge>
                        )}
                      </div>

                      <div className="mt-2 flex items-center justify-end gap-1 sm:mt-2.5 sm:gap-1.5">
                        <ProductDetailDrawer product={entry} />
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1 px-2 text-xs"
                          aria-label={`Chỉnh sửa sản phẩm ${entry.name}`}
                          onClick={() => setEditingProduct(entry)}
                        >
                          <Pen className="size-3.5" />
                          <span className="hidden sm:inline">Sửa</span>
                        </Button>
                        <DeleteProduct
                          productId={entry.id}
                          productName={entry.name}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {meta && totalPages > 1 && !keyword && !selectedSlug && (
            <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Trang{" "}
                <strong className="font-mono text-foreground">
                  {meta.page}
                </strong>{" "}
                /{" "}
                <strong className="font-mono text-foreground">
                  {totalPages}
                </strong>
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={meta.page <= 1}
                  onClick={() =>
                    setSearchParams((prev) => {
                      const next = new URLSearchParams(prev);
                      next.set("page", String(meta.page - 1));
                      return next;
                    })
                  }
                >
                  Trang trước
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={meta.page >= totalPages}
                  onClick={() =>
                    setSearchParams((prev) => {
                      const next = new URLSearchParams(prev);
                      next.set("page", String(meta.page + 1));
                      return next;
                    })
                  }
                >
                  Trang sau
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Controlled Edit Drawer đặt ở ngoài Table để luôn mở ổn định mọi lần click */}
      <UpdateProductDrawer
        product={editingProduct}
        onClose={() => setEditingProduct(null)}
      />
    </div>
  );
};
