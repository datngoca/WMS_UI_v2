import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  HelpCircle,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  List,
  LogIn,
  LogOut,
  Minus,
  Moon,
  Package,
  PackageCheck,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  SlidersHorizontal,
  Sun,
  UserRound,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { Head } from "@/components/seo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { paths } from "@/config/paths";
import { logoutFromServer, useCurrentUser } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useCategories } from "@/features/categories/api/get-categories";
import { useInventories } from "@/features/inventory/api/get-inventories";
import { useProducts } from "@/features/products/api/get-products";
import { useTheme } from "@/hooks/use-theme";
import type { Category, Product } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatCurrency, formatNumber } from "@/utils/format";

import { useShopCartStore } from "../store/shop-cart-store";
import {
  buildBreadcrumbSchema,
  buildCollectionSchema,
  buildFaqSchema,
  buildOrganizationSchema,
  buildProductSlug,
  buildWebSiteSchema,
  getSiteOrigin,
  SHOP_BRAND_NAME,
  SHOP_FAQ_ITEMS,
} from "../utils/seo-utils";
import { ProductQuickViewModal } from "./product-quick-view-modal";
import { ShopAuthModal } from "./shop-auth-modal";
import { ShopCartDrawer } from "./shop-cart-drawer";
import { ShopMyOrdersDrawer } from "./shop-my-orders-drawer";

type SortMode = "default" | "price_asc" | "price_desc" | "name_asc";
type PriceRange = "all" | "under_50k" | "50k_200k" | "over_200k";
type ViewMode = "grid" | "list";

const PAGE_SIZE = 24;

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

const getBaseUnit = (product: Product) =>
  product.productUnits?.find((u) => u.isBaseUnit) ?? product.productUnits?.[0];

export const ShopView = () => {
  const navigate = useNavigate();
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const { theme, toggleTheme } = useTheme();
  const { addNotification } = useNotifications();
  const { token, refreshToken, username, clearSession } = useAuthStore();
  const isLoggedIn = Boolean(token || refreshToken);
  const meQuery = useCurrentUser();
  const currentUser = meQuery.data?.data;
  const isAdmin = Boolean(
    currentUser?.roles?.some((r) => r.name === "ROLE_ADMIN"),
  );

  const {
    items: cartItems,
    wishlistIds,
    addItem,
    updateQuantity,
    toggleWishlist,
  } = useShopCartStore();

  const [keyword, setKeyword] = React.useState("");
  const deferredKeyword = React.useDeferredValue(keyword);
  const [sortMode, setSortMode] = React.useState<SortMode>("default");
  const [priceRange, setPriceRange] = React.useState<PriceRange>("all");
  const [onlyInStock, setOnlyInStock] = React.useState(false);
  const [onlyWishlist, setOnlyWishlist] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<ViewMode>("grid");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [openFaqIdx, setOpenFaqIdx] = React.useState<number | null>(0);

  const [cartOpen, setCartOpen] = React.useState(false);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [myOrdersOpen, setMyOrdersOpen] = React.useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    React.useState<Product | null>(null);

  const catalogRef = React.useRef<HTMLDivElement>(null);

  // Tải trọn danh mục (tối đa 1000 SP) và phân trang mượt tại client theo PAGE_SIZE = 24
  const productsQuery = useProducts({ page: 1, size: 1000 });
  const categoriesQuery = useCategories({});
  const inventoriesQuery = useInventories({ page: 1, size: 1000 });

  const allProducts = React.useMemo(
    () => productsQuery.data?.data ?? [],
    [productsQuery.data],
  );
  const allCategories = React.useMemo(
    () => flattenCategories(categoriesQuery.data?.data ?? []),
    [categoriesQuery.data],
  );
  const activeCategory = React.useMemo(
    () =>
      categorySlug
        ? allCategories.find((c) => c.slug === categorySlug) ?? null
        : null,
    [allCategories, categorySlug],
  );
  const selectedCategoryId = activeCategory?.id ?? null;
  const inventories = React.useMemo(
    () => inventoriesQuery.data?.data ?? [],
    [inventoriesQuery.data],
  );

  const stockMap = React.useMemo(() => {
    const map = new Map<number, number>();
    for (const inv of inventories) {
      map.set(inv.productId, inv.quantity);
    }
    return map;
  }, [inventories]);

  const categoryCountMap = React.useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of allProducts) {
      for (const c of p.categories ?? []) {
        counts.set(c.id, (counts.get(c.id) ?? 0) + 1);
      }
    }
    return counts;
  }, [allProducts]);

  const inStockCount = React.useMemo(
    () => allProducts.filter((p) => (stockMap.get(p.id) ?? 0) > 0).length,
    [allProducts, stockMap],
  );

  const filteredProducts = React.useMemo(() => {
    const q = deferredKeyword.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      if (
        selectedCategoryId !== null &&
        !p.categories?.some((c) => c.id === selectedCategoryId)
      ) {
        return false;
      }
      if (onlyInStock && (stockMap.get(p.id) ?? 0) <= 0) {
        return false;
      }
      if (onlyWishlist && !wishlistIds.includes(p.id)) {
        return false;
      }
      if (priceRange !== "all") {
        const price = Number(getBaseUnit(p)?.price ?? 0);
        if (priceRange === "under_50k" && price >= 50_000) return false;
        if (
          priceRange === "50k_200k" &&
          (price < 50_000 || price > 200_000)
        )
          return false;
        if (priceRange === "over_200k" && price <= 200_000) return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.productUnits?.some((u) => u.barcode?.toLowerCase().includes(q))
      );
    });

    if (sortMode === "price_asc") {
      return [...list].sort(
        (a, b) =>
          Number(getBaseUnit(a)?.price ?? 0) -
          Number(getBaseUnit(b)?.price ?? 0),
      );
    }
    if (sortMode === "price_desc") {
      return [...list].sort(
        (a, b) =>
          Number(getBaseUnit(b)?.price ?? 0) -
          Number(getBaseUnit(a)?.price ?? 0),
      );
    }
    if (sortMode === "name_asc") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name, "vi"));
    }
    return list;
  }, [
    allProducts,
    selectedCategoryId,
    onlyInStock,
    onlyWishlist,
    priceRange,
    wishlistIds,
    deferredKeyword,
    sortMode,
    stockMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const visibleProducts = React.useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const pageNumbers = React.useMemo(() => {
    const pages: (number | "...")[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (safePage > 3) pages.push("...");
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (safePage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  }, [totalPages, safePage]);

  const goToPage = (page: number) => {
    setCurrentPage(page);
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  const isFiltered = Boolean(
    keyword ||
      selectedCategoryId !== null ||
      onlyInStock ||
      onlyWishlist ||
      priceRange !== "all",
  );

  const resetFilters = () => {
    setKeyword("");
    setOnlyInStock(false);
    setOnlyWishlist(false);
    setPriceRange("all");
    setSortMode("default");
    setCurrentPage(1);
    if (categorySlug) {
      navigate(paths.shop.getHref());
    }
  };

  const handleLogout = async () => {
    try {
      await logoutFromServer(refreshToken);
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất
    } finally {
      clearSession();
      addNotification({
        type: "info",
        title: "Đã đăng xuất tài khoản",
      });
    }
  };

  const handleQuickAdd = (product: Product) => {
    if (isAdmin) {
      addNotification({
        type: "warning",
        title: "Không được phép mua hàng",
        message: "Tài khoản Quản trị viên không được phép đặt mua hàng tại cửa hàng.",
      });
      return;
    }
    const stock = stockMap.get(product.id) ?? 0;
    if (stock <= 0) return;

    const baseUnit = getBaseUnit(product);
    const lineId = `${product.id}-${baseUnit?.unit?.id ?? 0}`;
    const existing = cartItems.find((i) => i.lineId === lineId);
    if (existing && existing.quantity >= stock) {
      addNotification({
        type: "warning",
        title: "Đã đạt giới hạn tồn kho",
        message: `Sản phẩm "${product.name}" hiện chỉ còn ${formatNumber(stock)} trong kho.`,
      });
      return;
    }

    addItem(product, baseUnit, 1);
    addNotification({
      type: "success",
      title: "Đã thêm vào giỏ hàng",
      message: product.name,
    });
  };

  const startIndex = filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredProducts.length);

  const origin = getSiteOrigin();
  const canonicalPath = activeCategory
    ? paths.shopCategory.getHref(activeCategory.slug)
    : paths.shop.getHref();
  const canonicalUrl = `${origin}${canonicalPath}`;

  const hasNonIndexableFilter = Boolean(
    keyword.trim() || onlyInStock || onlyWishlist || priceRange !== "all",
  );

  const seoTitle = activeCategory
    ? `${activeCategory.name} giá tốt mỗi ngày — ${SHOP_BRAND_NAME}`
    : `${SHOP_BRAND_NAME} — Siêu thị thực phẩm & hàng tiêu dùng giá tốt`;

  const seoDescription = activeCategory
    ? `Mua ${activeCategory.name} tươi ngon, giá tốt mỗi ngày tại siêu thị ${SHOP_BRAND_NAME}. ${formatNumber(filteredProducts.length)} sản phẩm sẵn hàng.`
    : `Đi chợ online tiện lợi tại ${SHOP_BRAND_NAME} — ${formatNumber(allProducts.length)} sản phẩm thực phẩm, bánh kẹo, đồ uống, gia vị, hàng tiêu dùng giá tốt mỗi ngày.`;

  const seoBreadcrumbs = React.useMemo(() => {
    const items = [{ name: "Trang chủ", path: paths.shop.getHref() }];
    if (activeCategory) {
      items.push({
        name: activeCategory.name,
        path: paths.shopCategory.getHref(activeCategory.slug),
      });
    }
    return items;
  }, [activeCategory]);

  const jsonLdSchemas = React.useMemo(
    () => [
      buildOrganizationSchema(),
      buildWebSiteSchema(),
      buildBreadcrumbSchema(seoBreadcrumbs),
      buildCollectionSchema({
        name: activeCategory ? activeCategory.name : `Danh mục sản phẩm ${SHOP_BRAND_NAME}`,
        description: seoDescription,
        canonicalUrl,
        products: filteredProducts,
      }),
      buildFaqSchema(SHOP_FAQ_ITEMS),
    ],
    [seoBreadcrumbs, activeCategory, seoDescription, canonicalUrl, filteredProducts],
  );

  return (
    <>
      <Head
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalUrl}
        robots={hasNonIndexableFilter ? "noindex, follow" : "index, follow"}
        keywords={
          activeCategory
            ? `${activeCategory.name}, mua ${activeCategory.name} online, siêu thị online, ${SHOP_BRAND_NAME}`
            : `siêu thị online, đi chợ online, thực phẩm giá tốt, ${SHOP_BRAND_NAME}`
        }
        jsonLd={jsonLdSchemas}
      />
      <div className="h-dvh w-full overflow-y-auto bg-background text-foreground">
        <OfflineBanner />

        {/* Top Supermarket Promo Strip */}
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-1.5 text-[11px] font-medium sm:justify-between">
            <span className="inline-flex items-center gap-1.5">
              <ShoppingBag className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Tươi ngon &amp; giá tốt mỗi ngày — Tồn kho cập nhật liên tục
              </span>
            </span>
            <span className="hidden items-center gap-4 md:inline-flex">
              <span>Hàng chính hãng, date mới</span>
              <span>•</span>
              <span>Đổi trả dễ dàng 7 ngày</span>
            </span>
          </div>
        </div>

        {/* Sticky E-Commerce Navbar */}
        <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
            {/* Brand Logo */}
            <button
              type="button"
              onClick={resetFilters}
              className="flex shrink-0 cursor-pointer items-center gap-2.5 text-left"
            >
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-2xs">
                <ShoppingBag className="size-4.5" aria-hidden="true" />
              </div>
              <div className="hidden sm:block">
                <span className="block font-display text-base font-extrabold tracking-tight text-foreground leading-none">
                  {SHOP_BRAND_NAME}
                </span>
                <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-primary">
                  Siêu thị giá tốt mỗi ngày
                </span>
              </div>
            </button>

            {/* Search Bar */}
            <div className="flex-1 max-w-lg">
              <SearchInput
                value={keyword}
                onChange={(val) => {
                  setKeyword(val);
                  setCurrentPage(1);
                }}
                placeholder="Bạn cần mua gì hôm nay? (VD: bánh mì, sữa, nước giặt...)"
                ariaLabel="Tìm kiếm sản phẩm tại siêu thị"
                className="sm:max-w-none"
              />
            </div>

            {/* Right E-Commerce Actions */}
            <div className="flex items-center gap-1.5 sm:gap-2">

              <Button
                variant={onlyWishlist ? "secondary" : "outline"}
                size="icon"
                className={cn(
                  "relative size-9 rounded-lg",
                  onlyWishlist && "border-primary/40 text-primary",
                )}
                onClick={() => {
                  setOnlyWishlist((v) => !v);
                  setCurrentPage(1);
                }}
                aria-label="Lọc sản phẩm yêu thích"
                title="Sản phẩm đã lưu yêu thích"
              >
                <Heart
                  className={cn("size-4", onlyWishlist && "fill-current")}
                />
                {wishlistIds.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-bold text-primary-foreground">
                    {wishlistIds.length}
                  </span>
                )}
              </Button>

              {(!isLoggedIn || isAdmin) && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-lg px-2.5"
                  onClick={() =>
                    navigate(
                      isAdmin
                        ? paths.app.dashboard.getHref()
                        : paths.auth.login.getHref(
                            paths.app.dashboard.getHref(),
                          ),
                    )
                  }
                  aria-label="Vào trang quản trị kho"
                  title="Vào trang quản trị kho"
                >
                  <LayoutDashboard className="size-4 text-primary" />
                  <span className="hidden text-xs font-semibold md:inline">
                    Quản trị
                  </span>
                </Button>
              )}

              <Button
                variant="outline"
                size="icon"
                className="size-9 rounded-lg"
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

              {/* Customer Account Menu */}
              {isLoggedIn ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-9 gap-1.5 rounded-lg px-2.5"
                      aria-label="Tài khoản khách hàng"
                    >
                      <UserRound className="size-4 text-primary" />
                      <span className="hidden max-w-24 truncate text-xs font-semibold md:inline">
                        {currentUser?.fullName || username}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <div className="px-3 py-2">
                      <p className="truncate text-xs font-bold text-foreground">
                        {currentUser?.fullName || username}
                      </p>
                      <p className="truncate font-mono text-[11px] text-muted-foreground">
                        @{username}
                      </p>
                    </div>
                    {!isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => setMyOrdersOpen(true)}
                          className="cursor-pointer gap-2 text-xs"
                        >
                          <PackageCheck className="size-3.5 text-primary" />
                          <span>Đơn hàng của tôi</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() =>
                            navigate(paths.app.dashboard.getHref())
                          }
                          className="cursor-pointer gap-2 text-xs font-semibold text-primary"
                        >
                          <LayoutDashboard className="size-3.5" />
                          <span>Vào Trang quản trị kho</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="cursor-pointer gap-2 text-xs text-destructive focus:text-destructive"
                    >
                      <LogOut className="size-3.5" />
                      <span>Đăng xuất</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5 rounded-lg px-2.5 sm:px-3"
                  onClick={() => setAuthModalOpen(true)}
                >
                  <LogIn className="size-3.5 text-primary" />
                  <span className="hidden text-xs font-semibold sm:inline">
                    Đăng nhập
                  </span>
                </Button>
              )}

              {/* Cart CTA (ẩn với tài khoản Quản trị viên) */}
              {!isAdmin && (
                <Button
                  size="sm"
                  className="relative h-9 gap-2 rounded-lg px-3 font-semibold"
                  onClick={() => setCartOpen(true)}
                  aria-label={`Mở giỏ hàng (${cartCount} sản phẩm)`}
                >
                  <ShoppingCart className="size-4" />
                  <span className="hidden sm:inline">Giỏ hàng</span>
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary-foreground/20 px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums">
                    {cartCount}
                  </span>
                </Button>
              )}
            </div>
          </div>
        </header>

        {isAdmin && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
              <div className="flex items-center gap-2 font-medium">
                <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  Bạn đang xem cửa hàng bằng tài khoản Quản trị viên — chức năng
                  đặt mua hàng đã được khóa.
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => navigate(paths.app.dashboard.getHref())}
                icon={<LayoutDashboard className="size-3.5" />}
              >
                Về Trang quản trị
              </Button>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 pb-24 lg:pb-14">
          {/* Category Breadcrumb (khi ở trang danh mục /shop/danh-muc/:slug) */}
          {activeCategory && (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <ol className="flex flex-wrap items-center gap-1.5">
                <li>
                  <Link
                    to={paths.shop.getHref()}
                    className="transition-colors hover:text-foreground"
                  >
                    Trang chủ
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-muted-foreground/60" />
                </li>
                <li aria-current="page" className="font-semibold text-foreground">
                  {activeCategory.name}
                </li>
              </ol>
            </nav>
          )}

          {/* Compact Supermarket Banner + Quick Category Tiles (Shopping-First) */}
          <section className="overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-2xs">
            <div className="grid gap-5 lg:grid-cols-12 lg:items-center">
              <div className="space-y-3 lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                  <ShoppingBag className="size-3.5" aria-hidden="true" />
                  <span>
                    {activeCategory
                      ? `${formatNumber(filteredProducts.length)} sản phẩm sẵn hàng`
                      : `Hơn ${formatNumber(inStockCount)} mặt hàng thiết yếu sẵn kho`}
                  </span>
                </div>

                <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl leading-[1.18]">
                  {activeCategory
                    ? `${activeCategory.name} — Giá tốt mỗi ngày`
                    : "Đi chợ online tiện lợi — Tươi ngon & giá tốt mỗi ngày"}
                </h1>

                <p className="max-w-xl text-sm text-muted-foreground leading-relaxed">
                  {activeCategory?.description?.trim() ||
                    "Thực phẩm, bánh kẹo, đồ uống, gia vị và đồ dùng gia đình đủ đầy quy cách lẻ, lốc, thùng với tồn kho cập nhật liên tục."}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 font-medium text-foreground">
                    <ShieldCheck className="size-3.5 text-primary" />
                    Hàng mới, chính hãng
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 font-medium text-foreground">
                    <Award className="size-3.5 text-primary" />
                    Lẻ hay thùng đều hời
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 font-medium text-foreground">
                    <RotateCcw className="size-3.5 text-primary" />
                    Đổi trả 7 ngày
                  </span>
                </div>
              </div>

              {/* Quick Category Shortcut Grid (giống Bách Hóa Xanh / WinMart) */}
              <div className="lg:col-span-6">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Ngành hàng phổ biến
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {formatNumber(allProducts.length)} sản phẩm
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {allCategories.slice(0, 6).map((cat) => {
                    const count = categoryCountMap.get(cat.id) ?? 0;
                    const active = selectedCategoryId === cat.id;
                    return (
                      <Link
                        key={cat.id}
                        to={paths.shopCategory.getHref(cat.slug)}
                        onClick={() => setCurrentPage(1)}
                        className={cn(
                          "group flex flex-col justify-between rounded-xl border p-3 transition-all",
                          active
                            ? "border-primary bg-primary/10 text-primary shadow-2xs"
                            : "border-border bg-muted/25 text-foreground hover:border-primary/40 hover:bg-muted/50",
                        )}
                      >
                        <span className="line-clamp-1 text-xs font-bold group-hover:text-primary">
                          {cat.name}
                        </span>
                        <span className="mt-1 font-mono text-[11px] text-muted-foreground">
                          {formatNumber(count)} mặt hàng
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Khu vực Danh mục & Sản phẩm */}
          <section ref={catalogRef} className="space-y-4 scroll-mt-20">
            {/* Header & Controls Toolbar */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                  {activeCategory ? activeCategory.name : "Tất cả sản phẩm"}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {filteredProducts.length > 0 ? (
                    <>
                      Hiển thị{" "}
                      <strong className="font-mono text-foreground">
                        {startIndex}–{endIndex}
                      </strong>{" "}
                      trên tổng{" "}
                      <strong className="font-mono text-foreground">
                        {formatNumber(filteredProducts.length)}
                      </strong>{" "}
                      sản phẩm
                      {onlyWishlist && " yêu thích"}
                    </>
                  ) : (
                    "Không có sản phẩm khớp với bộ lọc hiện tại"
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Lọc khoảng giá */}
                <div className="inline-flex items-center gap-1 rounded-lg border border-border bg-card p-1">
                  {(
                    [
                      { id: "all", label: "Mọi giá" },
                      { id: "under_50k", label: "< 50k" },
                      { id: "50k_200k", label: "50k–200k" },
                      { id: "over_200k", label: "> 200k" },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setPriceRange(r.id);
                        setCurrentPage(1);
                      }}
                      className={cn(
                        "cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors",
                        priceRange === r.id
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>

                {/* Chỉ hàng còn sẵn */}
                <button
                  type="button"
                  onClick={() => {
                    setOnlyInStock((v) => !v);
                    setCurrentPage(1);
                  }}
                  aria-pressed={onlyInStock}
                  className={cn(
                    "inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
                    onlyInStock
                      ? "border-primary bg-primary/12 text-primary font-semibold"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>Còn hàng</span>
                </button>

                {/* Sắp xếp */}
                <div className="relative inline-flex items-center">
                  <SlidersHorizontal
                    className="pointer-events-none absolute left-2.5 size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Sắp xếp sản phẩm"
                    value={sortMode}
                    onChange={(e) => {
                      setSortMode(e.target.value as SortMode);
                      setCurrentPage(1);
                    }}
                    className="h-9 cursor-pointer rounded-lg border border-input bg-card pl-8 pr-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="default">Mặc định</option>
                    <option value="price_asc">Giá: Thấp → Cao</option>
                    <option value="price_desc">Giá: Cao → Thấp</option>
                    <option value="name_asc">Tên: A → Z</option>
                  </select>
                </div>

                {/* Chế độ xem Lưới / Danh sách */}
                <div
                  role="group"
                  aria-label="Chế độ hiển thị sản phẩm"
                  className="inline-flex items-center rounded-lg border border-border bg-card p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    aria-pressed={viewMode === "grid"}
                    aria-label="Hiển thị dạng lưới"
                    title="Dạng lưới"
                    className={cn(
                      "flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors",
                      viewMode === "grid"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <LayoutGrid className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("list")}
                    aria-pressed={viewMode === "list"}
                    aria-label="Hiển thị dạng danh sách gọn"
                    title="Dạng danh sách"
                    className={cn(
                      "flex size-8 cursor-pointer items-center justify-center rounded-md transition-colors",
                      viewMode === "list"
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <List className="size-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Category Chips Strip (Crawlable SEO Internal Links) */}
            <div className="flex items-center justify-between gap-3">
              <nav
                aria-label="Danh mục ngành hàng"
                className="scrollbar-none flex flex-1 items-center gap-1.5 overflow-x-auto pb-1"
              >
                <Link
                  to={paths.shop.getHref()}
                  onClick={() => setCurrentPage(1)}
                  aria-current={selectedCategoryId === null ? "page" : undefined}
                  className={cn(
                    "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                    selectedCategoryId === null
                      ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                  )}
                >
                  Tất cả{" "}
                  <span className="ml-1 font-mono text-[10px] opacity-80">
                    {allProducts.length}
                  </span>
                </Link>
                {allCategories.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  const count = categoryCountMap.get(cat.id) ?? 0;
                  return (
                    <Link
                      key={cat.id}
                      to={paths.shopCategory.getHref(cat.slug)}
                      onClick={() => setCurrentPage(1)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                          : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {cat.name}
                      {count > 0 && (
                        <span className="ml-1.5 font-mono text-[10px] opacity-75">
                          {count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              {isFiltered && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="shrink-0 cursor-pointer text-xs font-semibold text-primary hover:underline"
                >
                  Xóa lọc
                </button>
              )}
            </div>

            {/* Product Display Area */}
            {productsQuery.isLoading ? (
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-border bg-card p-3.5 space-y-3"
                  >
                    <Skeleton className="h-32 w-full rounded-lg" />
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3.5 w-1/2" />
                    <div className="flex items-center justify-between pt-2">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-8 w-20 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            ) : productsQuery.isError ? (
              <ErrorState
                title="Không thể tải danh sách sản phẩm"
                message="Hệ thống đang gặp gián đoạn khi kết nối máy chủ. Vui lòng thử lại."
                onRetry={() => productsQuery.refetch()}
                isRetrying={productsQuery.isFetching}
              />
            ) : visibleProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title={
                  isFiltered
                    ? "Không tìm thấy sản phẩm phù hợp"
                    : "Cửa hàng chưa có sản phẩm nào"
                }
                description={
                  isFiltered
                    ? "Hãy thử từ khóa khác hoặc xóa bộ lọc để khám phá toàn bộ sản phẩm."
                    : "Các sản phẩm chính hãng sẽ sớm được cập nhật."
                }
                isFiltered={isFiltered}
                onResetFilter={resetFilters}
              />
            ) : viewMode === "grid" ? (
              /* GRID VIEW — Tỷ lệ gọn gàng, mật độ tối ưu */
              <div className="grid gap-3.5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleProducts.map((product) => {
                  const baseUnit = getBaseUnit(product);
                  const price = Number(baseUnit?.price ?? 0);
                  const unitName = baseUnit?.unit?.name ?? "ĐVT";
                  const unitCount = product.productUnits?.length ?? 0;
                  const stock = stockMap.get(product.id) ?? 0;
                  const isOutOfStock = stock <= 0;
                  const displayImg = baseUnit?.imageUrl || product.imageUrl;
                  const isWished = wishlistIds.includes(product.id);

                  const baseLineId = `${product.id}-${baseUnit?.unit?.id ?? 0}`;
                  const inCartLine = cartItems.find(
                    (i) => i.lineId === baseLineId,
                  );

                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs transition-all duration-200 hover:border-primary/45 hover:shadow-md"
                    >
                      {/* Visual Header: Ảnh thật dùng 16:10, chưa có ảnh dùng dải emblem gọn */}
                      {displayImg ? (
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setQuickViewProduct(product)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setQuickViewProduct(product);
                            }
                          }}
                          className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <img
                            src={displayImg}
                            alt={`${product.name} (${product.sku}) chính hãng tại ${SHOP_BRAND_NAME}`}
                            loading="lazy"
                            decoding="async"
                            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                          />
                          <div className="absolute left-2.5 top-2.5">
                            {isOutOfStock ? (
                              <Badge variant="destructive">Hết hàng</Badge>
                            ) : stock <= 10 ? (
                              <Badge variant="warning" className="font-mono">
                                Còn {stock}
                              </Badge>
                            ) : (
                              <Badge
                                variant="success"
                                className="bg-card/90 backdrop-blur-xs"
                              >
                                Sẵn kho
                              </Badge>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(product.id);
                            }}
                            aria-label={
                              isWished
                                ? `Bỏ thích ${product.name}`
                                : `Lưu yêu thích ${product.name}`
                            }
                            className={cn(
                              "absolute right-2.5 top-2.5 flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card/90 backdrop-blur-xs transition-colors",
                              isWished
                                ? "text-destructive border-destructive/30"
                                : "text-muted-foreground hover:text-destructive",
                            )}
                          >
                            <Heart
                              className={cn(
                                "size-3.5",
                                isWished && "fill-current",
                              )}
                            />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 border-b border-border/60 bg-muted/25 px-3.5 py-2.5">
                          <div className="flex items-center gap-2 min-w-0">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => setQuickViewProduct(product)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  setQuickViewProduct(product);
                                }
                              }}
                              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary/12 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"
                            >
                              <Package className="size-4.5" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <span className="block truncate font-mono text-[11px] font-semibold text-foreground">
                                {product.sku}
                              </span>
                              <span className="block truncate text-[10px] text-muted-foreground">
                                {product.categories?.[0]?.name || "Chính hãng"}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isOutOfStock ? (
                              <Badge
                                variant="destructive"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                Hết
                              </Badge>
                            ) : stock <= 10 ? (
                              <Badge
                                variant="warning"
                                className="px-1.5 py-0 font-mono text-[10px]"
                              >
                                Còn {stock}
                              </Badge>
                            ) : (
                              <Badge
                                variant="success"
                                className="px-1.5 py-0 text-[10px]"
                              >
                                Sẵn kho
                              </Badge>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleWishlist(product.id)}
                              aria-label={
                                isWished
                                  ? `Bỏ thích ${product.name}`
                                  : `Lưu yêu thích ${product.name}`
                              }
                              className={cn(
                                "flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-muted",
                                isWished
                                  ? "text-destructive"
                                  : "text-muted-foreground hover:text-destructive",
                              )}
                            >
                              <Heart
                                className={cn(
                                  "size-3.5",
                                  isWished && "fill-current",
                                )}
                              />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Card Content */}
                      <div className="flex flex-1 flex-col p-3.5">
                        {displayImg && (
                          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                            <span className="truncate font-medium">
                              {product.categories?.[0]?.name || "Chính hãng"}
                            </span>
                            <span className="shrink-0 font-mono">
                              {product.sku}
                            </span>
                          </div>
                        )}

                        <h3
                          className="line-clamp-2 font-display text-sm font-bold leading-snug text-foreground transition-colors group-hover:text-primary"
                          title={product.name}
                        >
                          <Link
                            to={paths.shopProduct.getHref(
                              buildProductSlug(product),
                            )}
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                          >
                            {product.name}
                          </Link>
                        </h3>

                        {unitCount > 1 && (
                          <div className="mt-1.5">
                            <Badge
                              variant="neutral"
                              className="gap-1 px-1.5 py-0 font-mono text-[10px]"
                            >
                              <Layers className="size-2.5" />
                              {unitCount} quy cách đóng gói
                            </Badge>
                          </div>
                        )}

                        <div className="mt-auto pt-3.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="font-mono text-base font-extrabold text-primary tabular-nums">
                              {formatCurrency(price)}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              /{unitName}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="size-8 shrink-0 rounded-lg"
                              onClick={() => setQuickViewProduct(product)}
                              aria-label={`Xem chi tiết ${product.name}`}
                              title="Xem chi tiết"
                            >
                              <Eye className="size-3.5" />
                            </Button>

                            {isAdmin ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled
                                className="h-8 flex-1 text-xs"
                              >
                                Chỉ xem (Admin)
                              </Button>
                            ) : isOutOfStock ? (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled
                                className="h-8 flex-1 text-xs"
                              >
                                Tạm hết hàng
                              </Button>
                            ) : inCartLine ? (
                              <div className="flex h-8 flex-1 items-center justify-between rounded-lg border border-primary/40 bg-primary/10 px-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(
                                      inCartLine.lineId,
                                      inCartLine.quantity - 1,
                                    )
                                  }
                                  aria-label={`Giảm số lượng ${product.name}`}
                                  className="flex size-6 cursor-pointer items-center justify-center rounded text-primary hover:bg-primary/15"
                                >
                                  <Minus className="size-3" />
                                </button>
                                <span className="font-mono text-xs font-bold text-primary tabular-nums">
                                  {inCartLine.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleQuickAdd(product)}
                                  disabled={inCartLine.quantity >= stock}
                                  aria-label={`Tăng số lượng ${product.name}`}
                                  className="flex size-6 cursor-pointer items-center justify-center rounded text-primary hover:bg-primary/15 disabled:opacity-40"
                                >
                                  <Plus className="size-3" />
                                </button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 flex-1 text-xs font-semibold"
                                onClick={() =>
                                  unitCount > 1
                                    ? setQuickViewProduct(product)
                                    : handleQuickAdd(product)
                                }
                                icon={<ShoppingCart className="size-3.5" />}
                              >
                                {unitCount > 1 ? "Chọn ĐV" : "Thêm giỏ"}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* LIST VIEW — Quét nhanh nhiều sản phẩm cùng lúc */
              <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
                {visibleProducts.map((product) => {
                  const baseUnit = getBaseUnit(product);
                  const price = Number(baseUnit?.price ?? 0);
                  const unitName = baseUnit?.unit?.name ?? "ĐVT";
                  const unitCount = product.productUnits?.length ?? 0;
                  const stock = stockMap.get(product.id) ?? 0;
                  const isOutOfStock = stock <= 0;
                  const displayImg = baseUnit?.imageUrl || product.imageUrl;
                  const isWished = wishlistIds.includes(product.id);
                  const baseLineId = `${product.id}-${baseUnit?.unit?.id ?? 0}`;
                  const inCartLine = cartItems.find(
                    (i) => i.lineId === baseLineId,
                  );

                  return (
                    <div
                      key={product.id}
                      className="flex flex-col gap-3 p-3.5 transition-colors hover:bg-muted/25 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setQuickViewProduct(product)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setQuickViewProduct(product);
                            }
                          }}
                          className="flex size-12 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border bg-muted/40"
                        >
                          {displayImg ? (
                            <img
                              src={displayImg}
                              alt={`${product.name} (${product.sku}) chính hãng`}
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover"
                            />
                          ) : (
                            <Package className="size-5 text-primary/70" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-display text-sm font-bold text-foreground hover:text-primary">
                            <Link
                              to={paths.shopProduct.getHref(
                                buildProductSlug(product),
                              )}
                              className="hover:underline"
                            >
                              {product.name}
                            </Link>
                          </h3>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <span className="font-mono text-[11px]">
                              {product.sku}
                            </span>
                            {product.categories?.[0]?.name && (
                              <>
                                <span>•</span>
                                <span>{product.categories[0].name}</span>
                              </>
                            )}
                            {unitCount > 1 && (
                              <Badge
                                variant="neutral"
                                className="px-1.5 py-0 font-mono text-[10px]"
                              >
                                {unitCount} quy cách
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <span className="block font-mono text-sm font-extrabold text-primary tabular-nums">
                            {formatCurrency(price)}
                            <span className="ml-1 text-[11px] font-normal text-muted-foreground">
                              /{unitName}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {isOutOfStock
                              ? "Hết hàng"
                              : `Tồn kho: ${formatNumber(stock)}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleWishlist(product.id)}
                            aria-label="Yêu thích"
                            className={cn(
                              "flex size-8 cursor-pointer items-center justify-center rounded-lg border border-border transition-colors hover:bg-muted",
                              isWished
                                ? "text-destructive border-destructive/30"
                                : "text-muted-foreground",
                            )}
                          >
                            <Heart
                              className={cn(
                                "size-3.5",
                                isWished && "fill-current",
                              )}
                            />
                          </button>

                          {isAdmin ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="h-8 text-xs"
                            >
                              Chỉ xem (Admin)
                            </Button>
                          ) : isOutOfStock ? (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled
                              className="h-8 text-xs"
                            >
                              Hết hàng
                            </Button>
                          ) : inCartLine ? (
                            <div className="inline-flex h-8 items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    inCartLine.lineId,
                                    inCartLine.quantity - 1,
                                  )
                                }
                                className="flex size-6 cursor-pointer items-center justify-center rounded text-primary hover:bg-primary/15"
                              >
                                <Minus className="size-3" />
                              </button>
                              <span className="w-6 text-center font-mono text-xs font-bold text-primary">
                                {inCartLine.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleQuickAdd(product)}
                                disabled={inCartLine.quantity >= stock}
                                className="flex size-6 cursor-pointer items-center justify-center rounded text-primary hover:bg-primary/15 disabled:opacity-40"
                              >
                                <Plus className="size-3" />
                              </button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              className="h-8 text-xs font-semibold"
                              onClick={() =>
                                unitCount > 1
                                  ? setQuickViewProduct(product)
                                  : handleQuickAdd(product)
                              }
                              icon={<ShoppingCart className="size-3.5" />}
                            >
                              {unitCount > 1 ? "Chọn ĐV" : "Thêm giỏ"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Thanh Phân trang (Pagination) */}
            {totalPages > 1 && (
              <nav
                aria-label="Phân trang danh mục sản phẩm"
                className="flex flex-col items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 sm:flex-row"
              >
                <span className="text-xs text-muted-foreground">
                  Trang{" "}
                  <strong className="font-mono text-foreground">
                    {safePage}
                  </strong>{" "}
                  /{" "}
                  <strong className="font-mono text-foreground">
                    {totalPages}
                  </strong>
                </span>

                <div className="flex flex-wrap items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs"
                    disabled={safePage <= 1}
                    onClick={() => goToPage(safePage - 1)}
                  >
                    <ChevronLeft className="mr-1 size-3.5" />
                    Trước
                  </Button>

                  {pageNumbers.map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 text-xs text-muted-foreground"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={p}
                        type="button"
                        onClick={() => goToPage(p)}
                        aria-current={p === safePage ? "page" : undefined}
                        className={cn(
                          "h-8 min-w-8 cursor-pointer rounded-md px-2 font-mono text-xs font-semibold tabular-nums transition-colors",
                          p === safePage
                            ? "bg-primary text-primary-foreground shadow-2xs"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        {p}
                      </button>
                    ),
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 px-2.5 text-xs"
                    disabled={safePage >= totalPages}
                    onClick={() => goToPage(safePage + 1)}
                  >
                    Sau
                    <ChevronRight className="ml-1 size-3.5" />
                  </Button>
                </div>
              </nav>
            )}
          </section>

          {/* Cam kết siêu thị (gọn gàng) */}
          <section className="grid gap-3.5 sm:grid-cols-3">
            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-foreground">
                  Hàng chính hãng, date mới
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                  Kiểm soát hạn sử dụng và mã vạch rõ ràng trên từng sản phẩm.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <Award className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-foreground">
                  Giá tốt — Lẻ hay thùng đều hời
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                  Linh hoạt chọn gói, hộp, lốc hoặc thùng ngay trên một trang.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
                <RotateCcw className="size-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-foreground">
                  Đổi trả dễ dàng 7 ngày
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                  Hỗ trợ đổi mới nhanh chóng nếu sản phẩm lỗi hoặc sai quy cách.
                </p>
              </div>
            </div>
          </section>

          {/* Câu hỏi thường gặp (FAQ) */}
          <section
            aria-labelledby="shop-faq-heading"
            className="rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-2xs"
          >
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
                <HelpCircle className="size-4.5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="shop-faq-heading"
                  className="font-display text-lg font-extrabold text-foreground"
                >
                  Câu hỏi thường gặp
                </h2>
                <p className="text-xs text-muted-foreground">
                  Thông tin tồn kho, quy cách đóng gói và chính sách đổi trả tại {SHOP_BRAND_NAME}.
                </p>
              </div>
            </div>

            <div className="divide-y divide-border rounded-xl border border-border bg-background/50">
              {SHOP_FAQ_ITEMS.map((faq, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={faq.question} className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                    >
                      <h3 className="font-display text-sm font-bold text-foreground">
                        {faq.question}
                      </h3>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                          isOpen && "rotate-180 text-primary",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-2.5 pr-6 text-xs leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* E-Commerce Footer with Crawlable SEO Category Hub */}
        <footer className="border-t border-border bg-card">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-4 text-xs">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <ShoppingBag className="size-4" />
                </span>
                <span className="font-display text-base font-extrabold text-foreground">
                  {SHOP_BRAND_NAME}
                </span>
              </div>
              <p className="max-w-xs text-muted-foreground leading-relaxed">
                Siêu thị thực phẩm &amp; hàng tiêu dùng thiết yếu. Giá tốt mỗi ngày, tồn kho cập nhật liên tục, đổi trả dễ dàng.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                Danh mục nổi bật
              </h3>
              <ul className="space-y-1.5 text-muted-foreground">
                <li>
                  <Link
                    to={paths.shop.getHref()}
                    className="hover:text-primary hover:underline"
                  >
                    Tất cả sản phẩm ({allProducts.length})
                  </Link>
                </li>
                {allCategories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={paths.shopCategory.getHref(cat.slug)}
                      className="hover:text-primary hover:underline"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                Hỗ trợ khách hàng
              </h3>
              <ul className="space-y-1.5 text-muted-foreground">
                {!isAdmin && (
                  <>
                    <li>
                      <button
                        type="button"
                        onClick={() =>
                          isLoggedIn
                            ? setMyOrdersOpen(true)
                            : setAuthModalOpen(true)
                        }
                        className="cursor-pointer hover:text-primary"
                      >
                        Lịch sử đơn hàng của tôi
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setCartOpen(true)}
                        className="cursor-pointer hover:text-primary"
                      >
                        Xem giỏ hàng hiện tại
                      </button>
                    </li>
                  </>
                )}
                {isAdmin && (
                  <li>Tài khoản Quản trị viên chỉ xem trước cửa hàng</li>
                )}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                Hệ thống vận hành
              </h3>
              <ul className="space-y-1.5 text-muted-foreground">
                {(!isLoggedIn || isAdmin) && (
                  <li>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          isAdmin
                            ? paths.app.dashboard.getHref()
                            : paths.auth.login.getHref(
                                paths.app.dashboard.getHref(),
                              ),
                        )
                      }
                      className="cursor-pointer hover:text-primary"
                    >
                      Cổng Quản trị Kho (WMS Admin)
                    </button>
                  </li>
                )}
                <li>Hàng chính hãng, date mới mỗi ngày</li>
                <li>Đổi trả linh hoạt trong 7 ngày</li>
              </ul>
            </div>
          </div>
        </footer>

        {/* Mobile Floating Cart Bar */}
        {!isAdmin && cartCount > 0 && (
          <div className="fixed inset-x-4 bottom-4 z-30 lg:hidden">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex w-full cursor-pointer items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-lg"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 items-center justify-center rounded-lg bg-primary-foreground/20 font-mono text-xs font-bold tabular-nums">
                  {cartCount}
                </span>
                <span className="text-sm font-semibold">Xem giỏ hàng</span>
              </div>
              <span className="font-mono text-sm font-extrabold tabular-nums">
                {formatCurrency(cartTotal)}
              </span>
            </button>
          </div>
        )}

        {/* Modals & Drawers */}
        <ProductQuickViewModal
          key={quickViewProduct?.id ?? "empty"}
          product={quickViewProduct}
          availableStock={
            quickViewProduct ? (stockMap.get(quickViewProduct.id) ?? 0) : 0
          }
          onClose={() => setQuickViewProduct(null)}
        />

        <ShopCartDrawer
          open={cartOpen}
          onOpenChange={setCartOpen}
          stockMap={stockMap}
          onOpenAuth={() => setAuthModalOpen(true)}
        />

        <ShopAuthModal
          open={authModalOpen}
          onOpenChange={setAuthModalOpen}
        />

        <ShopMyOrdersDrawer
          open={myOrdersOpen}
          onOpenChange={setMyOrdersOpen}
          allProducts={allProducts}
          onOpenCart={() => setCartOpen(true)}
        />
      </div>
    </>
  );
};
