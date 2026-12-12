import {
  ArrowLeft,
  Award,
  Barcode,
  Box,
  CheckCircle2,
  ChevronRight,
  Heart,
  Layers,
  LayoutDashboard,
  Minus,
  Moon,
  Package,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sun,
} from "lucide-react";
import * as React from "react";
import { Link, useParams } from "react-router-dom";

import { Head } from "@/components/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { Skeleton } from "@/components/ui/skeleton";
import { paths } from "@/config/paths";
import { useCurrentUser } from "@/features/auth/api/login";
import { useCategories } from "@/features/categories/api/get-categories";
import { useInventories } from "@/features/inventory/api/get-inventories";
import { useProduct } from "@/features/products/api/get-product";
import { useProductVariants } from "@/features/products/api/get-product-variants";
import { useProducts } from "@/features/products/api/get-products";
import { useTheme } from "@/hooks/use-theme";
import type { Category, Product, ProductUnit } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency, formatNumber } from "@/utils/format";

import { useShopCartStore } from "../store/shop-cart-store";
import {
  buildBreadcrumbSchema,
  buildProductSchema,
  buildProductSlug,
  extractProductIdFromSlug,
  getProductBaseUnit,
  getSiteOrigin,
  SHOP_BRAND_NAME,
} from "../utils/seo-utils";
import { ShopAuthModal } from "./shop-auth-modal";
import { ShopCartDrawer } from "./shop-cart-drawer";

const flattenCategories = (items: Category[] = []): Category[] => {
  let out: Category[] = [];
  for (const c of items) {
    out.push(c);
    if (c.children?.length) {
      out = out.concat(flattenCategories(c.children));
    }
  }
  return out;
};

export const ShopProductDetailView = () => {
  const { productSlug } = useParams<{ productSlug: string }>();
  const productId = extractProductIdFromSlug(productSlug);
  const { theme, toggleTheme } = useTheme();
  const { addNotification } = useNotifications();
  const meQuery = useCurrentUser();
  const isAdmin = Boolean(
    meQuery.data?.data?.roles?.some((r) => r.name === "ROLE_ADMIN"),
  );
  const { items: cartItems, wishlistIds, addItem, toggleWishlist } =
    useShopCartStore();

  const [cartOpen, setCartOpen] = React.useState(false);
  const [authOpen, setAuthOpen] = React.useState(false);
  const [selectedUnitId, setSelectedUnitId] = React.useState<number | null>(
    null,
  );
  const [quantity, setQuantity] = React.useState(1);

  const productQuery = useProduct({
    productId: productId ?? 0,
    queryConfig: { enabled: Boolean(productId) },
  });

  const inventoriesQuery = useInventories({ page: 1, size: 1000 });
  const categoriesQuery = useCategories({});
  const productsQuery = useProducts({ page: 1, size: 200 });

  const product: Product | undefined = productQuery.data?.data;

  const variantsQuery = useProductVariants({
    variantGroup: product?.variantGroup,
  });
  const siblingVariants = React.useMemo(
    () => variantsQuery.data?.data ?? [],
    [variantsQuery.data],
  );

  const stockMap = React.useMemo(() => {
    const map = new Map<number, number>();
    const list = inventoriesQuery.data?.data ?? [];
    for (const inv of list) {
      map.set(inv.productId, (map.get(inv.productId) ?? 0) + inv.quantity);
    }
    return map;
  }, [inventoriesQuery.data]);

  const flatCategories = React.useMemo(
    () => flattenCategories(categoriesQuery.data?.data ?? []),
    [categoriesQuery.data],
  );

  const primaryCategory = React.useMemo(() => {
    const catRef = product?.categories?.[0];
    if (!catRef) return null;
    return flatCategories.find((c) => c.id === catRef.id) ?? null;
  }, [product, flatCategories]);

  const units: ProductUnit[] = product?.productUnits ?? [];
  const activeUnit: ProductUnit | undefined =
    units.find((u) => u.unit.id === selectedUnitId) ??
    (product ? getProductBaseUnit(product) : undefined);

  const stockQty = product ? (stockMap.get(product.id) ?? 0) : 0;
  const maxSelectableQty = activeUnit
    ? Math.max(0, Math.floor(stockQty / Math.max(1, activeUnit.exchangeValue)))
    : stockQty;
  const isOutOfStock = maxSelectableQty <= 0;

  const relatedProducts = React.useMemo(() => {
    if (!product) return [];
    const all = productsQuery.data?.data ?? [];
    const primaryCatId = product.categories?.[0]?.id;
    return all
      .filter((p) => {
        if (p.id === product.id) return false;
        if (!primaryCatId) return true;
        return p.categories?.some((c) => c.id === primaryCatId);
      })
      .slice(0, 4);
  }, [product, productsQuery.data]);

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const isWishlisted = product ? wishlistIds.includes(product.id) : false;

  const handleAddToCart = (openCartAfter = false) => {
    if (isAdmin) {
      addNotification({
        type: "warning",
        title: "Không được phép mua hàng",
        message: "Tài khoản Quản trị viên không được phép đặt mua hàng.",
      });
      return;
    }
    if (!product || !activeUnit || isOutOfStock) return;
    const safeQty = Math.min(Math.max(1, quantity), maxSelectableQty);
    addItem(product, activeUnit, safeQty);
    addNotification({
      type: "success",
      title: "Đã thêm vào giỏ hàng",
      message: `${safeQty} × ${product.name} (${activeUnit.unit.name})`,
    });
    if (openCartAfter) {
      setCartOpen(true);
    }
  };

  const origin = getSiteOrigin();
  const canonicalPath = product
    ? paths.shopProduct.getHref(buildProductSlug(product))
    : paths.shop.getHref();
  const canonicalUrl = `${origin}${canonicalPath}`;

  const breadcrumbs = React.useMemo(() => {
    const items = [{ name: "Trang chủ", path: paths.shop.getHref() }];
    if (primaryCategory) {
      items.push({
        name: primaryCategory.name,
        path: paths.shopCategory.getHref(primaryCategory.slug),
      });
    }
    if (product) {
      items.push({
        name: product.name,
        path: paths.shopProduct.getHref(buildProductSlug(product)),
      });
    }
    return items;
  }, [primaryCategory, product]);

  const seoTitle = product
    ? `${product.name} (${product.sku}) — Giá tốt tại ${SHOP_BRAND_NAME}`
    : "Chi tiết sản phẩm";

  const seoDescription = product
    ? `Mua ${product.name} mã ${product.sku}${activeUnit ? ` giá ${formatCurrency(activeUnit.price)}/${activeUnit.unit.name}` : ""} tại siêu thị ${SHOP_BRAND_NAME}. ${stockQty > 0 ? `Còn ${formatNumber(stockQty)} sản phẩm sẵn hàng` : "Tạm hết hàng"}.`
    : `Thông tin chi tiết sản phẩm tại ${SHOP_BRAND_NAME}.`;

  const jsonLd = product
    ? [
        buildProductSchema({ product, canonicalUrl, stockQty }),
        buildBreadcrumbSchema(breadcrumbs),
      ]
    : undefined;

  return (
    <div
      key={productSlug}
      className="h-dvh w-full overflow-y-auto bg-background text-foreground selection:bg-primary/20"
    >
      <Head
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalUrl}
        ogType="product"
        ogImage={activeUnit?.imageUrl || product?.imageUrl}
        robots={product ? "index, follow" : "noindex, follow"}
        keywords={
          product
            ? `${product.name}, ${product.sku}, ${primaryCategory?.name ?? "siêu thị online"}, ${SHOP_BRAND_NAME}`
            : undefined
        }
        jsonLd={jsonLd}
      />

      <OfflineBanner />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              to={paths.shop.getHref()}
              className="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
            >
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <ShoppingBag className="size-4.5" />
              </div>
              <div className="hidden sm:block">
                <span className="block font-display text-sm font-extrabold tracking-tight text-foreground">
                  {SHOP_BRAND_NAME}
                </span>
                <span className="block text-[11px] font-medium text-muted-foreground">
                  Siêu thị giá tốt mỗi ngày
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? "Chuyển sang giao diện sáng"
                  : "Chuyển sang giao diện tối"
              }
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>

            {isAdmin ? (
              <Link to={paths.app.dashboard.getHref()}>
                <Button variant="default" size="sm" className="gap-2">
                  <LayoutDashboard className="size-4" />
                  <span>Trang quản trị</span>
                </Button>
              </Link>
            ) : (
              <Button
                variant="default"
                size="sm"
                className="relative gap-2"
                onClick={() => setCartOpen(true)}
              >
                <ShoppingCart className="size-4" />
                <span className="hidden sm:inline">Giỏ hàng</span>
                {totalCartCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-background px-1.5 text-[11px] font-bold text-foreground">
                    {totalCartCount}
                  </span>
                )}
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
        >
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link
                to={paths.shop.getHref()}
                className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                Trang chủ
              </Link>
            </li>
            {primaryCategory && (
              <>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-muted-foreground/60" />
                </li>
                <li>
                  <Link
                    to={paths.shopCategory.getHref(primaryCategory.slug)}
                    className="transition-colors hover:text-foreground"
                  >
                    {primaryCategory.name}
                  </Link>
                </li>
              </>
            )}
            {product && (
              <>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-muted-foreground/60" />
                </li>
                <li
                  aria-current="page"
                  className="max-w-[260px] truncate font-medium text-foreground sm:max-w-md"
                >
                  {product.name}
                </li>
              </>
            )}
          </ol>
        </nav>

        {/* Loading State */}
        {productQuery.isLoading && (
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <Skeleton className="aspect-square w-full rounded-2xl" />
            </div>
            <div className="space-y-4 lg:col-span-7">
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-10 w-3/4" />
              <Skeleton className="h-12 w-48" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-12 w-64" />
            </div>
          </div>
        )}

        {/* Error State */}
        {productQuery.isError && (
          <ErrorState
            title="Không tải được thông tin sản phẩm"
            message="Kết nối đến máy chủ sản phẩm đang gặp sự cố. Vui lòng thử lại hoặc quay về danh mục cửa hàng."
            onRetry={() => productQuery.refetch()}
            isRetrying={productQuery.isFetching}
          />
        )}

        {/* Not Found State */}
        {!productQuery.isLoading &&
          !productQuery.isError &&
          (!productId || !product) && (
            <EmptyState
              icon={Package}
              title="Không tìm thấy sản phẩm"
              description="Đường dẫn sản phẩm không tồn tại hoặc đã ngừng kinh doanh."
              action={
                <Link to={paths.shop.getHref()}>
                  <Button>Quay lại trang chủ</Button>
                </Link>
              }
            />
          )}

        {/* Product Detail Article */}
        {product && (
          <>
            <article className="grid gap-8 lg:grid-cols-12">
              {/* Visual Column */}
              <div className="space-y-4 lg:col-span-5">
                <div className="overflow-hidden rounded-2xl border border-border bg-card">
                  {activeUnit?.imageUrl || product.imageUrl ? (
                    <img
                      src={activeUnit?.imageUrl || product.imageUrl}
                      alt={`${product.name} (${product.sku}) chính hãng từ ${SHOP_BRAND_NAME}`}
                      loading="eager"
                      decoding="async"
                      className="aspect-square w-full object-cover"
                    />
                  ) : (
                    <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 bg-gradient-to-br from-muted/60 via-card to-primary/5 p-8 text-center">
                      <div className="flex size-16 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-primary">
                        <Package className="size-8" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          SKU: {product.sku}
                        </p>
                        <p className="max-w-xs text-sm font-semibold text-foreground">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Hàng chính hãng, sẵn kho tại {SHOP_BRAND_NAME}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Supermarket Guarantee Strip */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-card p-3 text-center">
                    <ShieldCheck className="mx-auto mb-1.5 size-4 text-emerald-500" />
                    <p className="text-[11px] font-semibold text-foreground">
                      Hàng chính hãng
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Date mới mỗi ngày
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-3 text-center">
                    <RotateCcw className="mx-auto mb-1.5 size-4 text-sky-500" />
                    <p className="text-[11px] font-semibold text-foreground">
                      Đổi trả 7 ngày
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Nếu hàng lỗi/móp
                    </p>
                  </div>
                </div>
              </div>

              {/* Purchase & Info Column */}
              <div className="space-y-6 lg:col-span-7">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      SKU: {product.sku}
                    </Badge>
                    {primaryCategory && (
                      <Link
                        to={paths.shopCategory.getHref(primaryCategory.slug)}
                      >
                        <Badge
                          variant="neutral"
                          className="cursor-pointer hover:bg-muted"
                        >
                          {primaryCategory.name}
                        </Badge>
                      </Link>
                    )}
                    {isOutOfStock ? (
                      <Badge variant="destructive">Tạm hết hàng</Badge>
                    ) : stockQty <= 10 ? (
                      <Badge variant="warning">
                        Sắp hết · Còn {formatNumber(stockQty)} tại kho
                      </Badge>
                    ) : (
                      <Badge variant="success">
                        <CheckCircle2 className="mr-1 size-3" />
                        Còn {formatNumber(stockQty)} sản phẩm tại kho
                      </Badge>
                    )}
                  </div>

                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    {product.name}
                  </h1>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {product.description?.trim() ||
                      `${product.name} (${product.sku}) chính hãng giá tốt mỗi ngày tại siêu thị ${SHOP_BRAND_NAME}. Tồn kho thực tế, hỗ trợ chọn linh hoạt quy cách đóng gói.`}
                  </p>
                </div>

                {/* Pricing Box */}
                <div className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <span className="block text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Giá bán tại siêu thị
                      </span>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="font-display text-3xl font-extrabold text-primary">
                          {activeUnit
                            ? formatCurrency(activeUnit.price)
                            : "Liên hệ"}
                        </span>
                        {activeUnit && (
                          <span className="text-sm font-medium text-muted-foreground">
                            / {activeUnit.unit.name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Variant Selector (Phân loại cùng dòng có ảnh riêng — VD: Pepsi Thường vs Pepsi Zero, Dasani 510ml vs 1.5L) */}
                  {siblingVariants.length > 1 && (
                    <div className="mt-5 space-y-2">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Phân loại sản phẩm ({siblingVariants.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {siblingVariants.map((variant) => {
                          const isCurrent = variant.id === product.id;
                          const vUnit = getProductBaseUnit(variant);
                          const vImg = vUnit?.imageUrl || variant.imageUrl;
                          return (
                            <Link
                              key={variant.id}
                              to={paths.shopProduct.getHref(
                                buildProductSlug(variant),
                              )}
                              className={cn(
                                "flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all",
                                isCurrent
                                  ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary"
                                  : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                              )}
                            >
                              {vImg ? (
                                <img
                                  src={vImg}
                                  alt={variant.variantLabel || variant.name}
                                  className="size-8 shrink-0 rounded-md object-cover border border-border/60"
                                />
                              ) : (
                                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                                  <Package className="size-3.5" />
                                </span>
                              )}
                              <div className="min-w-0">
                                <span className="block max-w-[140px] truncate text-xs font-bold">
                                  {variant.variantLabel || variant.name}
                                </span>
                                {vUnit && (
                                  <span className="block font-mono text-[11px] font-semibold text-primary">
                                    {formatCurrency(vUnit.price)}
                                  </span>
                                )}
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Unit Selector */}
                  {units.length > 0 && (
                    <div className="mt-5 space-y-2">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Chọn quy cách / đơn vị ({units.length})
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {units.map((u) => {
                          const isSelected = activeUnit?.unit.id === u.unit.id;
                          return (
                            <button
                              key={u.unit.id}
                              type="button"
                              onClick={() => {
                                setSelectedUnitId(u.unit.id);
                                setQuantity(1);
                              }}
                              className={cn(
                                "flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all",
                                isSelected
                                  ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary"
                                  : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground",
                              )}
                            >
                              <span className="text-xs font-bold">
                                {u.unit.name}
                                {u.exchangeValue > 1 && (
                                  <span className="ml-1 font-mono text-[11px] font-normal text-muted-foreground">
                                    (×{u.exchangeValue})
                                  </span>
                                )}
                              </span>
                              <span className="font-mono text-xs font-semibold text-primary">
                                {formatCurrency(u.price)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity & CTAs */}
                  {isAdmin ? (
                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200">
                      <div className="flex items-center gap-2 font-medium">
                        <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>
                          Tài khoản Quản trị viên chỉ xem trước sản phẩm và không được đặt mua hàng.
                        </span>
                      </div>
                      <Link to={paths.app.dashboard.getHref()}>
                        <Button size="sm" variant="outline" className="h-8 text-xs">
                          Về Trang quản trị
                        </Button>
                      </Link>
                    </div>
                  ) : (
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <div className="flex items-center rounded-xl border border-border bg-background">
                      <button
                        type="button"
                        disabled={isOutOfStock || quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Giảm số lượng"
                        className="flex size-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="w-12 text-center font-mono text-sm font-bold">
                        {isOutOfStock ? 0 : quantity}
                      </span>
                      <button
                        type="button"
                        disabled={isOutOfStock || quantity >= maxSelectableQty}
                        onClick={() =>
                          setQuantity((q) => Math.min(maxSelectableQty, q + 1))
                        }
                        aria-label="Tăng số lượng"
                        className="flex size-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground disabled:opacity-40"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>

                    <Button
                      size="lg"
                      className="flex-1 gap-2 sm:flex-none sm:min-w-[200px]"
                      disabled={isOutOfStock || !activeUnit}
                      onClick={() => handleAddToCart(false)}
                    >
                      <ShoppingCart className="size-4" />
                      {isOutOfStock ? "Tạm hết hàng" : "Thêm vào giỏ hàng"}
                    </Button>

                    <Button
                      size="lg"
                      variant="secondary"
                      disabled={isOutOfStock || !activeUnit}
                      onClick={() => handleAddToCart(true)}
                    >
                      Mua ngay
                    </Button>

                    <Button
                      size="icon"
                      variant="outline"
                      onClick={() => toggleWishlist(product.id)}
                      aria-label={
                        isWishlisted
                          ? "Bỏ khỏi danh sách yêu thích"
                          : "Thêm vào danh sách yêu thích"
                      }
                      className={cn(
                        "size-10",
                        isWishlisted &&
                          "border-rose-500/40 bg-rose-500/10 text-rose-500",
                      )}
                    >
                      <Heart
                        className={cn("size-4", isWishlisted && "fill-current")}
                      />
                    </Button>
                  </div>
                  )}
                </div>

                {/* Technical Specifications Table (Extractable for Buyers & AI Search) */}
                <section
                  aria-labelledby="specs-heading"
                  className="rounded-2xl border border-border bg-card p-5"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <Layers className="size-4 text-primary" />
                    <h2
                      id="specs-heading"
                      className="font-display text-base font-bold text-foreground"
                    >
                      Thông số kỹ thuật & Quy cách đóng gói
                    </h2>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <tbody className="divide-y divide-border/70">
                        <tr>
                          <th className="w-44 py-2.5 pr-4 font-medium text-muted-foreground">
                            Mã sản phẩm (SKU)
                          </th>
                          <td className="py-2.5 font-mono font-semibold text-foreground">
                            {product.sku}
                          </td>
                        </tr>
                        {activeUnit?.barcode && (
                          <tr>
                            <th className="py-2.5 pr-4 font-medium text-muted-foreground">
                              <span className="inline-flex items-center gap-1.5">
                                <Barcode className="size-3.5" />
                                Mã vạch (Barcode)
                              </span>
                            </th>
                            <td className="py-2.5 font-mono text-foreground">
                              {activeUnit.barcode}
                            </td>
                          </tr>
                        )}
                        <tr>
                          <th className="py-2.5 pr-4 font-medium text-muted-foreground">
                            Danh mục
                          </th>
                          <td className="py-2.5 text-foreground">
                            {primaryCategory ? (
                              <Link
                                to={paths.shopCategory.getHref(
                                  primaryCategory.slug,
                                )}
                                className="font-medium text-primary hover:underline"
                              >
                                {primaryCategory.name}
                              </Link>
                            ) : (
                              "Sản phẩm chính hãng"
                            )}
                          </td>
                        </tr>
                        <tr>
                          <th className="py-2.5 pr-4 font-medium text-muted-foreground">
                            Đơn vị quy đổi
                          </th>
                          <td className="py-2.5 text-foreground">
                            {units.length > 0
                              ? units
                                  .map(
                                    (u) =>
                                      `${u.unit.name} (${formatCurrency(u.price)})`,
                                  )
                                  .join(" · ")
                              : "Đơn vị tiêu chuẩn"}
                          </td>
                        </tr>
                        <tr>
                          <th className="py-2.5 pr-4 font-medium text-muted-foreground">
                            Tình trạng kho thực
                          </th>
                          <td className="py-2.5 text-foreground">
                            {stockQty > 0
                              ? `Còn hàng (${formatNumber(stockQty)} đơn vị cơ sở)`
                              : "Tạm hết hàng — đang chờ nhập lô mới"}
                          </td>
                        </tr>
                        {product.specs?.map((spec, idx) => (
                          <tr key={`${spec.label}-${idx}`}>
                            <th className="py-2.5 pr-4 font-medium text-muted-foreground">
                              {spec.label}
                            </th>
                            <td className="py-2.5 text-foreground">
                              {spec.value}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </article>

            {/* Related Products (Internal Linking for SEO) */}
            {relatedProducts.length > 0 && (
              <section
                aria-labelledby="related-heading"
                className="mt-12 border-t border-border pt-8"
              >
                <div className="mb-5 flex items-center justify-between gap-4">
                  <div>
                    <h2
                      id="related-heading"
                      className="font-display text-lg font-extrabold text-foreground"
                    >
                      Sản phẩm cùng danh mục
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Khám phá thêm các mã hàng chính hãng cùng nhóm từ kho{" "}
                      {SHOP_BRAND_NAME}.
                    </p>
                  </div>
                  {primaryCategory && (
                    <Link
                      to={paths.shopCategory.getHref(primaryCategory.slug)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Xem tất cả {primaryCategory.name}
                      <ChevronRight className="size-3.5" />
                    </Link>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {relatedProducts.map((rel) => {
                    const relUnit = getProductBaseUnit(rel);
                    const relStock = stockMap.get(rel.id) ?? 0;
                    return (
                      <Link
                        key={rel.id}
                        to={paths.shopProduct.getHref(buildProductSlug(rel))}
                        className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-md"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-muted-foreground">
                              <Box className="size-3.5 text-primary/70" />
                              {rel.sku}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                relStock > 0
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-destructive/10 text-destructive",
                              )}
                            >
                              {relStock > 0
                                ? `Còn ${formatNumber(relStock)}`
                                : "Hết hàng"}
                            </span>
                          </div>
                          <h3 className="line-clamp-2 text-sm font-bold text-foreground transition-colors group-hover:text-primary">
                            {rel.name}
                          </h3>
                        </div>

                        <div className="mt-4 flex items-baseline justify-between border-t border-border/60 pt-3">
                          <span className="font-display text-base font-extrabold text-primary">
                            {relUnit ? formatCurrency(relUnit.price) : "Liên hệ"}
                          </span>
                          {relUnit && (
                            <span className="text-[11px] text-muted-foreground">
                              /{relUnit.unit.name}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      {/* Compact Footer */}
      <footer className="mt-12 border-t border-border bg-card/40 py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Award className="size-4 text-primary" />
            <span>
              © {new Date().getFullYear()} {SHOP_BRAND_NAME} — Siêu thị thực phẩm &amp; hàng tiêu dùng giá tốt mỗi ngày.
            </span>
          </div>
          <Link
            to={paths.shop.getHref()}
            className="font-medium text-primary hover:underline"
          >
            Xem toàn bộ danh mục sản phẩm →
          </Link>
        </div>
      </footer>

      <ShopCartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        stockMap={stockMap}
        onOpenAuth={() => setAuthOpen(true)}
      />
      <ShopAuthModal open={authOpen} onOpenChange={setAuthOpen} />
    </div>
  );
};
