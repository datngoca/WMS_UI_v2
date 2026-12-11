import { Barcode, Package } from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/ui/error-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table } from "@/components/ui/table";
import { paths } from "@/config/paths";
import { useCategories } from "@/features/categories/api/get-categories";
import type { Category } from "@/types/api";
import { formatCurrency } from "@/utils/format";

import { useProducts } from "../api/get-products";
import { useProductsBySlug } from "../api/get-products-by-slug";
import { DeleteProduct } from "./delete-product";
import { ProductDetailDrawer } from "./product-detail-drawer";
import { CreateProduct, UpdateProduct } from "./product-form-drawer";

const flattenCategories = (items: Category[] = [], prefix = ""): { slug: string; label: string }[] => {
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

export const ProductList = () => {
  const [searchParams] = useSearchParams();
  const page = +(searchParams.get("page") || 1);

  const [keyword, setKeyword] = React.useState("");
  const [selectedSlug, setSelectedSlug] = React.useState("");

  const categoriesQuery = useCategories({});
  const flatCategories = React.useMemo(
    () => flattenCategories(categoriesQuery.data?.data ?? []),
    [categoriesQuery.data],
  );

  const allProductsQuery = useProducts({
    page,
    size: 10,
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
    const q = keyword.trim().toLowerCase();
    if (!q) return rawProducts;
    return rawProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.productUnits?.some((u) => u.barcode?.toLowerCase().includes(q)),
    );
  }, [rawProducts, keyword]);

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

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput
            value={keyword}
            onChange={setKeyword}
            placeholder="Tìm theo tên, mã SKU hoặc Barcode..."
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

        <p className="text-xs text-muted-foreground">
          Hiển thị{" "}
          <span className="font-mono font-semibold text-foreground">
            {filteredProducts.length}
          </span>
          {meta ? (
            <>
              {" "}
              /{" "}
              <span className="font-mono font-semibold text-foreground">
                {meta.total}
              </span>
            </>
          ) : null}{" "}
          sản phẩm
        </p>
      </div>

      <Table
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
          onResetFilter: () => {
            setKeyword("");
            setSelectedSlug("");
          },
          action: !isFiltered ? <CreateProduct /> : undefined,
        }}
        columns={[
          {
            title: "Sản phẩm & Mã định danh",
            field: "name",
            Cell({ entry }) {
              const baseUnit =
                entry.productUnits?.find((u) => u.isBaseUnit) ??
                entry.productUnits?.[0];
              return (
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40">
                    {entry.imageUrl ? (
                      <img
                        src={entry.imageUrl}
                        alt={entry.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="size-4.5 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="truncate font-semibold text-foreground"
                      title={entry.name}
                    >
                      {entry.name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-muted-foreground">
                      <span>{entry.sku}</span>
                      {baseUnit?.barcode && (
                        <>
                          <span className="text-border">•</span>
                          <span className="inline-flex items-center gap-1">
                            <Barcode className="size-3" />
                            {baseUnit.barcode}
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
                return <span className="text-xs text-muted-foreground">—</span>;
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
            title: "Đơn vị & Quy cách",
            field: "productUnits",
            Cell({ entry }) {
              const units = entry.productUnits ?? [];
              if (!units.length) {
                return <span className="text-xs text-muted-foreground">Chưa gắn ĐVT</span>;
              }
              const baseUnit = units.find((u) => u.isBaseUnit) ?? units[0];
              return (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="success" className="font-mono">
                    {baseUnit.unit?.name || baseUnit.unit?.code}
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
            title: "Giá cơ sở",
            field: "id",
            className: "text-right",
            Cell({ entry }) {
              const baseUnit =
                entry.productUnits?.find((u) => u.isBaseUnit) ??
                entry.productUnits?.[0];
              return (
                <div className="text-right font-mono tabular-nums">
                  <span className="font-semibold text-foreground">
                    {baseUnit ? formatCurrency(baseUnit.price) : "—"}
                  </span>
                </div>
              );
            },
          },
          {
            title: "Thao tác",
            field: "id",
            className: "w-32 text-right",
            Cell({ entry }) {
              return (
                <div className="flex items-center justify-end gap-1.5">
                  <ProductDetailDrawer product={entry} />
                  <UpdateProduct product={entry} />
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
                totalPages: Math.ceil(meta.total / meta.size),
                currentPage: meta.page,
                rootUrl: paths.app.product.getHref(),
                totalItems: meta.total,
              }
            : undefined
        }
      />
    </div>
  );
};
