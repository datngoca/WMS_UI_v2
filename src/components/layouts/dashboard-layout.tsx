import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  Boxes,
  CheckCircle2,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  ReceiptText,
  Ruler,
  ShieldUser,
  ShoppingCart,
  Store,
  Sun,
  UserRound,
  UsersRound,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { paths } from "@/config/paths";
import { logoutFromServer } from "@/features/auth/api/login";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { useTheme } from "@/hooks/use-theme";
import { api } from "@/lib/api-client";
import type { ApiResponse, Inventory } from "@/types/api";
import { cn } from "@/utils/cn";

type NavItem = {
  name: string;
  to: string;
  icon: LucideIcon;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    label: "Điều hành",
    items: [
      {
        name: "Tổng quan",
        to: paths.app.dashboard.getHref(),
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: "Kho & Hàng hóa",
    items: [
      {
        name: "Tồn kho Nhập / Xuất",
        to: paths.app.inventory.getHref(),
        icon: Warehouse,
      },
      {
        name: "Sản phẩm",
        to: paths.app.product.getHref(),
        icon: Package,
      },
      {
        name: "Danh mục",
        to: paths.app.category.getHref(),
        icon: FolderTree,
      },
      {
        name: "Đơn vị tính",
        to: paths.app.unit.getHref(),
        icon: Ruler,
      },
    ],
  },
  {
    label: "Bán hàng & Đối tác",
    items: [
      {
        name: "Điểm bán hàng (POS)",
        to: paths.app.pos.getHref(),
        icon: ReceiptText,
      },
      {
        name: "Đơn hàng xuất bán",
        to: paths.app.order.getHref(),
        icon: ShoppingCart,
      },
      {
        name: "Khách hàng",
        to: paths.app.customer.getHref(),
        icon: UsersRound,
      },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      {
        name: "Tài khoản & Vai trò",
        to: paths.app.account.getHref(),
        icon: ShieldUser,
      },
    ],
  },
];

const routeLabelMap: Record<string, string> = {
  [paths.app.dashboard.getHref()]: "Bảng điều khiển tổng quan",
  [paths.app.inventory.getHref()]: "Quản lý tồn kho",
  [paths.app.product.getHref()]: "Danh mục sản phẩm",
  [paths.app.category.getHref()]: "Cây phân nhóm ngành hàng",
  [paths.app.unit.getHref()]: "Đơn vị tính & Quy đổi",
  [paths.app.pos.getHref()]: "Điểm bán hàng (POS)",
  [paths.app.order.getHref()]: "Đơn hàng & Xuất bán",
  [paths.app.customer.getHref()]: "Danh bạ khách hàng",
  [paths.app.account.getHref()]: "Tài khoản & Phân quyền",
  [paths.app.profile.getHref()]: "Hồ sơ cá nhân",
};

export const DashboardLayout = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const { username, refreshToken, clearSession } = useAuthStore();

  const handleLogout = async () => {
    try {
      await logoutFromServer(refreshToken);
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất cục bộ
    } finally {
      clearSession();
      navigate(paths.auth.login.getHref(), { replace: true });
    }
  };

  const inventoryAlertsQuery = useQuery({
    queryKey: ["inventories", { page: 1, size: 50 }],
    queryFn: (): Promise<ApiResponse<Inventory[]>> =>
      api.get("/inventory?page=1&size=50"),
    retry: false,
    staleTime: 30_000,
  });

  const lowStockItems = React.useMemo(() => {
    const items = inventoryAlertsQuery.data?.data ?? [];
    return items.filter((item) => item.quantity <= 10);
  }, [inventoryAlertsQuery.data]);

  const currentBreadcrumb =
    routeLabelMap[location.pathname] ?? "Không gian quản trị kho";

  const renderNavContent = (onItemClick?: () => void) => (
    <nav
      aria-label="Điều hướng chính"
      className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4"
    >
      {navGroups.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
            {group.label}
          </p>
          {group.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onItemClick}
              className={({ isActive }) =>
                cn(
                  "group flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  isActive &&
                    "bg-primary text-primary-foreground shadow-2xs hover:bg-primary/95 hover:text-primary-foreground font-semibold",
                )
              }
            >
              <item.icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.name}</span>
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-14 items-center gap-3 border-b border-border px-4">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-2xs">
            <Boxes className="size-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block truncate font-display text-base font-extrabold tracking-tight text-foreground leading-none">
              WMS Ledger
            </span>
            <span className="mt-1 block truncate font-mono text-[11px] text-muted-foreground leading-none">
              Quản trị Kho vận v2
            </span>
          </div>
        </div>

        {renderNavContent()}

        <div className="border-t border-border p-3">
          <button
            type="button"
            onClick={() => navigate(paths.app.profile.getHref())}
            className="flex w-full cursor-pointer items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-left transition-colors hover:bg-accent"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/15 font-mono text-xs font-bold uppercase text-primary">
              {(username || "AD").slice(0, 2)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">
                {username || "Người dùng"}
              </p>
              <p className="truncate text-[11px] text-muted-foreground">
                Xem hồ sơ cá nhân
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-h-0 flex-1 flex-col md:pl-64">
        <OfflineBanner />

        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur sm:px-6">
          {/* Mobile Menu Trigger & Brand */}
          <div className="flex items-center gap-2.5 md:hidden">
            <Drawer open={mobileOpen} onOpenChange={setMobileOpen}>
              <DrawerTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-10 rounded-lg"
                  aria-label="Mở menu điều hướng"
                >
                  <Menu className="size-5" />
                </Button>
              </DrawerTrigger>
              <DrawerContent
                side="left"
                className="flex h-full w-72 max-w-[85vw] flex-col bg-card p-0"
              >
                <DrawerHeader className="border-b border-border p-4 text-left">
                  <DrawerTitle className="flex items-center gap-2.5 font-display text-base font-bold">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Boxes className="size-4" aria-hidden="true" />
                    </span>
                    <span>WMS Ledger</span>
                  </DrawerTitle>
                  <DrawerDescription className="text-xs">
                    Hệ thống quản lý kho & đơn xuất bán
                  </DrawerDescription>
                </DrawerHeader>
                {renderNavContent(() => setMobileOpen(false))}
              </DrawerContent>
            </Drawer>

            <span className="font-display text-base font-extrabold tracking-tight text-foreground">
              WMS Ledger
            </span>
          </div>

          {/* Context Title on Desktop */}
          <div className="hidden md:flex md:items-center md:gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Phân hệ:
            </span>
            <span className="text-sm font-semibold text-foreground">
              {currentBreadcrumb}
            </span>
          </div>

          {/* Right Header Utilities */}
          <div className="flex items-center gap-2">
            {/* Link to Public Storefront */}
            <Button
              variant="outline"
              size="sm"
              className="hidden h-9 gap-1.5 rounded-lg sm:inline-flex"
              onClick={() => navigate(paths.shop.getHref())}
              title="Mở trang trưng bày sản phẩm cho khách"
            >
              <Store className="size-3.5 text-primary" />
              <span className="text-xs font-semibold">Gian hàng</span>
            </Button>

            {/* Theme Toggle */}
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
              title={
                theme === "dark" ? "Giao diện sáng" : "Giao diện tối"
              }
            >
              {theme === "dark" ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </Button>

            {/* Real-time Low Stock Notifications */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="relative size-9 rounded-lg"
                  aria-label="Cảnh báo tồn kho"
                >
                  <Bell className="size-4" />
                  {lowStockItems.length > 0 && (
                    <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive font-mono text-[10px] font-bold text-destructive-foreground">
                      {lowStockItems.length > 9 ? "9+" : lowStockItems.length}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-[calc(100vw-2rem)] max-w-sm sm:w-80"
              >
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="font-display text-sm font-bold text-foreground">
                    Cảnh báo tồn kho
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {lowStockItems.length} mã cần chú ý
                  </span>
                </div>
                <DropdownMenuSeparator />
                {lowStockItems.length === 0 ? (
                  <div className="flex flex-col items-center gap-1.5 px-4 py-6 text-center">
                    <CheckCircle2 className="size-6 text-success" aria-hidden="true" />
                    <p className="text-xs font-medium text-foreground">
                      Tồn kho ổn định
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Không có mặt hàng nào chạm ngưỡng cảnh báo (&le; 10).
                    </p>
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto">
                    {lowStockItems.slice(0, 6).map((item) => (
                      <DropdownMenuItem
                        key={item.id}
                        onClick={() => navigate(paths.app.inventory.getHref())}
                        className="flex cursor-pointer items-start gap-3 p-3"
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                            item.quantity === 0
                              ? "bg-destructive/15 text-destructive"
                              : "bg-warning/15 text-warning",
                          )}
                        >
                          <AlertTriangle className="size-3.5" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {item.productName}
                          </p>
                          <p className="font-mono text-[11px] text-muted-foreground">
                            {item.productSku} • Còn tồn:{" "}
                            <span className="font-bold text-foreground">
                              {item.quantity}
                            </span>
                          </p>
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </div>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate(paths.app.inventory.getHref())}
                  className="cursor-pointer justify-center py-2 text-xs font-semibold text-primary"
                >
                  Mở trang Quản lý tồn kho →
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* User Account Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-2 rounded-lg px-2.5"
                  aria-label="Tài khoản người dùng"
                >
                  <UserRound className="size-4 text-primary" />
                  <span className="hidden max-w-28 truncate text-xs font-semibold sm:inline">
                    {username || "admin"}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2.5 py-2">
                  <p className="truncate text-xs font-semibold text-foreground">
                    {username || "Người dùng"}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Tài khoản quản trị kho
                  </p>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate(paths.app.profile.getHref())}
                  className="cursor-pointer gap-2 text-xs"
                >
                  <UserRound className="size-3.5" />
                  <span>Hồ sơ cá nhân</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate(paths.app.account.getHref())}
                  className="cursor-pointer gap-2 text-xs"
                >
                  <ShieldUser className="size-3.5" />
                  <span>Quản lý tài khoản</span>
                </DropdownMenuItem>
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
          </div>
        </header>

        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
