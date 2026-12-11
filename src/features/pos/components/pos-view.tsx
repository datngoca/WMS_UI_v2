import * as React from "react";
import {
  ArrowRight,
  Banknote,
  CreditCard,
  Layers,
  Minus,
  Package,
  PauseCircle,
  Plus,
  QrCode,
  Receipt,
  ScanBarcode,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/dialog/confirmation-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useNotifications } from "@/components/ui/notifications";
import { SearchInput } from "@/components/ui/search-input";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories } from "@/features/categories/api/get-categories";
import { useCreateOrder } from "@/features/orders/api/create-order";
import { useProducts } from "@/features/products/api/get-products";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { cn } from "@/utils/cn";
import { formatCurrency, formatNumberWithDots } from "@/utils/format";
import type { Product } from "@/types/api";

import type { PaymentMethod, PosCartItem, PosOrder } from "../types";
import { PosReceiptModal } from "./pos-receipt-modal";
import { PosScannerModal } from "./pos-scanner-modal";

const PAYMENT_METHODS: {
  id: PaymentMethod;
  label: string;
  shortLabel: string;
  icon: React.ElementType;
}[] = [
  { id: "cash", label: "Tiền mặt", shortLabel: "Tiền mặt", icon: Banknote },
  { id: "qr", label: "Chuyển khoản QR", shortLabel: "QR", icon: QrCode },
  { id: "card", label: "Thẻ thanh toán", shortLabel: "Thẻ", icon: CreditCard },
];

const Panel = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xs",
      className,
    )}
    {...props}
  />
);

const SectionHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/30 px-3.5 py-3",
      className,
    )}
    {...props}
  />
);

const ProductGridSkeleton = () => (
  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 min-[1700px]:grid-cols-4">
    {Array.from({ length: 8 }).map((_, index) => (
      <div
        key={index}
        className="space-y-2.5 rounded-xl border border-border bg-card p-3"
      >
        <div className="flex gap-2.5">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-2.5 w-1/2" />
          </div>
        </div>
        <Skeleton className="h-4 w-24" />
      </div>
    ))}
  </div>
);

export const PosView = () => {
  const { addNotification } = useNotifications();
  const username = useAuthStore((state) => state.username);
  const createOrderMutation = useCreateOrder();

  const productsQuery = useProducts({ page: 1, size: 1000 });
  const categoriesQuery = useCategories({});

  const [cart, setCart] = React.useState<PosCartItem[]>([]);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [barcodeInput, setBarcodeInput] = React.useState("");
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<
    number | null
  >(null);

  const [discountType, setDiscountType] = React.useState<"percent" | "fixed">(
    "percent",
  );
  const [discountValue, setDiscountValue] = React.useState<number>(0);
  const [taxRate] = React.useState<number>(0);

  const [paymentMethod, setPaymentMethod] =
    React.useState<PaymentMethod>("cash");
  const [customerMoneyInput, setCustomerMoneyInput] =
    React.useState<string>("");
  const [isCustomCustomerMoney, setIsCustomCustomerMoney] =
    React.useState<boolean>(false);
  const customerMoneyInputRef = React.useRef<HTMLInputElement>(null);

  const [isScannerOpen, setIsScannerOpen] = React.useState(false);
  const [completedOrder, setCompletedOrder] = React.useState<PosOrder | null>(
    null,
  );
  const [heldOrders, setHeldOrders] = React.useState<
    { id: string; time: string; cart: PosCartItem[] }[]
  >([]);

  const [mobileTab, setMobileTab] = React.useState<"catalog" | "cart">(
    "catalog",
  );

  const allProducts = React.useMemo(
    () => productsQuery.data?.data ?? [],
    [productsQuery.data],
  );
  const categories = React.useMemo(
    () => categoriesQuery.data?.data ?? [],
    [categoriesQuery.data],
  );

  const filteredProducts = React.useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return allProducts
      .filter((product) => {
      const matchSearch =
        !keyword ||
        product.name.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        product.productUnits?.some((unit) =>
          unit.sku?.toLowerCase().includes(keyword),
        );

      const matchCategory =
        selectedCategoryId === null ||
        product.categories?.some((category) => category.id === selectedCategoryId);

        return matchSearch && matchCategory;
      })
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  }, [allProducts, searchQuery, selectedCategoryId]);

  const cartCount = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const playBeep = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch {
      // Âm thanh chỉ là phản hồi phụ, bỏ qua nếu trình duyệt chặn
    }
  };

  const addToCart = React.useCallback(
    (product: Product, specificUnitId?: number) => {
      const availableUnits = product.productUnits || [];
      const unit =
        specificUnitId !== undefined
          ? availableUnits.find(
              (item) =>
                item.unit?.id === specificUnitId || item.id === specificUnitId,
            )
          : availableUnits.find((item) => item.isBaseUnit) || availableUnits[0];

      const unitId = unit?.unit?.id || unit?.id || 1;
      const unitName = unit?.unit?.name || "Mặc định";
      const unitPrice = unit?.price ?? 0;
      const unitSku = unit?.sku || product.sku;

      const cartLineId = `${product.id}-${unitId}`;

      setCart((prev) => {
        const existingIndex = prev.findIndex((item) => item.id === cartLineId);
        if (existingIndex > -1) {
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + 1,
          };
          return updated;
        }

        return [
          ...prev,
          {
            id: cartLineId,
            productId: product.id,
            product,
            unitId,
            unitName,
            price: unitPrice,
            quantity: 1,
            sku: unitSku,
          },
        ];
      });

      playBeep();
    },
    [],
  );

  const changeCartItemUnit = (cartItemId: string, newUnitId: number) => {
    setCart((prev) => {
      const item = prev.find((line) => line.id === cartItemId);
      if (!item) return prev;

      const product = item.product;
      const newUnit = product.productUnits?.find(
        (unit) => (unit.unit?.id || unit.id) === newUnitId,
      );
      if (!newUnit) return prev;

      const newUnitName = newUnit.unit?.name || "Mặc định";
      const newUnitPrice = newUnit.price ?? 0;
      const newUnitSku = newUnit.sku || product.sku;
      const newCartLineId = `${product.id}-${newUnitId}`;

      const existingNewIndex = prev.findIndex(
        (line) => line.id === newCartLineId && line.id !== cartItemId,
      );

      if (existingNewIndex > -1) {
        return prev
          .filter((line) => line.id !== cartItemId)
          .map((line, index) =>
            index === existingNewIndex
              ? { ...line, quantity: line.quantity + item.quantity }
              : line,
          );
      }

      return prev.map((line) =>
        line.id === cartItemId
          ? {
              ...line,
              id: newCartLineId,
              unitId: newUnitId,
              unitName: newUnitName,
              price: newUnitPrice,
              sku: newUnitSku,
            }
          : line,
      );
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      const next = prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as PosCartItem[];

      if (next.length === 0) {
        setIsCustomCustomerMoney(false);
        setCustomerMoneyInput("");
      }
      return next;
    });
  };

  const setExactQuantity = (id: string, qty: number) => {
    if (Number.isNaN(qty) || qty <= 0) return;
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: qty } : item)),
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (next.length === 0) {
        setIsCustomCustomerMoney(false);
        setCustomerMoneyInput("");
      }
      return next;
    });
  };

  const clearCart = () => {
    setCart([]);
    setIsCustomCustomerMoney(false);
    setCustomerMoneyInput("");
    setDiscountValue(0);
  };

  const holdOrder = () => {
    if (cart.length === 0) return;
    const newHold = {
      id: `DH-${Date.now().toString().slice(-4)}`,
      time: new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      cart: [...cart],
    };
    setHeldOrders((prev) => [...prev, newHold]);
    setCart([]);
    setIsCustomCustomerMoney(false);
    setCustomerMoneyInput("");
    addNotification({
      type: "info",
      title: `Đã lưu tạm đơn ${newHold.id}`,
      message: "Mở lại bất cứ lúc nào từ thanh đơn tạm trong giỏ hàng.",
    });
  };

  const resumeHoldOrder = (holdId: string) => {
    const order = heldOrders.find((hold) => hold.id === holdId);
    if (!order) return;
    setCart(order.cart);
    setHeldOrders((prev) => prev.filter((hold) => hold.id !== holdId));
    setMobileTab("cart");
  };

  const handleBarcodeLookup = (code: string) => {
    const trimmed = code.trim().toLowerCase();
    if (!trimmed) return;

    let foundProduct: Product | undefined;
    let foundUnitId: number | undefined;

    for (const product of allProducts) {
      if (product.sku.toLowerCase() === trimmed) {
        foundProduct = product;
        break;
      }
      const matchingUnit = product.productUnits?.find(
        (unit) => unit.sku?.toLowerCase() === trimmed,
      );
      if (matchingUnit) {
        foundProduct = product;
        foundUnitId = matchingUnit.unit?.id || matchingUnit.id;
        break;
      }
    }

    if (foundProduct) {
      addToCart(foundProduct, foundUnitId);
      addNotification({
        type: "success",
        title: `Đã thêm: ${foundProduct.name}`,
      });
    } else {
      addNotification({
        type: "warning",
        title: "Không tìm thấy sản phẩm",
        message: `Mã "${code}" chưa khớp với SKU hoặc mã vạch nào trong kho.`,
      });
    }
  };

  const handleBarcodeSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!barcodeInput.trim()) return;
    handleBarcodeLookup(barcodeInput);
    setBarcodeInput("");
  };

  const subtotal = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const discountAmount = React.useMemo(() => {
    if (discountType === "percent") {
      return (subtotal * Math.min(100, Math.max(0, discountValue))) / 100;
    }
    return Math.min(subtotal, Math.max(0, discountValue));
  }, [subtotal, discountType, discountValue]);

  const taxAmount = React.useMemo(
    () => ((subtotal - discountAmount) * taxRate) / 100,
    [subtotal, discountAmount, taxRate],
  );

  const total = React.useMemo(
    () => Math.max(0, subtotal - discountAmount + taxAmount),
    [subtotal, discountAmount, taxAmount],
  );

  const effectiveCustomerMoney = React.useMemo(() => {
    if (cart.length === 0 || paymentMethod !== "cash") return total;
    if (isCustomCustomerMoney) {
      if (!customerMoneyInput) return 0;
      const num = Number(customerMoneyInput);
      return Number.isNaN(num) ? 0 : num;
    }
    return total;
  }, [
    cart.length,
    paymentMethod,
    isCustomCustomerMoney,
    customerMoneyInput,
    total,
  ]);

  const changeMoney = React.useMemo(() => {
    if (paymentMethod !== "cash") return 0;
    return Math.max(0, effectiveCustomerMoney - total);
  }, [paymentMethod, effectiveCustomerMoney, total]);

  const cashSuggestions = React.useMemo(() => {
    if (total <= 0) return [];
    const suggestions = new Set<number>();
    const denominations = [20000, 50000, 100000, 200000, 500000];
    for (const denom of denominations) {
      if (denom > total) suggestions.add(denom);
    }
    const round10k = Math.ceil(total / 10000) * 10000;
    if (round10k > total) suggestions.add(round10k);
    const round50k = Math.ceil(total / 50000) * 50000;
    if (round50k > total) suggestions.add(round50k);
    const round100k = Math.ceil(total / 100000) * 100000;
    if (round100k > total) suggestions.add(round100k);
    const round500k = Math.ceil(total / 500000) * 500000;
    if (round500k > total) suggestions.add(round500k);
    if (total >= 500000) {
      const roundMillion = Math.ceil(total / 1000000) * 1000000;
      if (roundMillion > total) suggestions.add(roundMillion);
      suggestions.add(roundMillion + 500000);
    }
    return Array.from(suggestions)
      .filter((amount) => amount > total)
      .sort((a, b) => a - b)
      .slice(0, 4);
  }, [total]);

  const displayCustomerMoney = React.useMemo(() => {
    if (cart.length === 0) return "";
    if (isCustomCustomerMoney) {
      return formatNumberWithDots(customerMoneyInput);
    }
    return total > 0 ? formatNumberWithDots(total) : "";
  }, [cart.length, isCustomCustomerMoney, customerMoneyInput, total]);

  const handleCustomerMoneyFocus = (
    event: React.FocusEvent<HTMLInputElement>,
  ) => {
    if (!isCustomCustomerMoney) {
      setCustomerMoneyInput(total > 0 ? String(total) : "");
      setIsCustomCustomerMoney(true);
    }
    setTimeout(() => {
      event.target.select();
    }, 0);
  };

  const handleCustomerMoneyChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setIsCustomCustomerMoney(true);
    const inputEl = event.target;
    const rawValue = inputEl.value;
    const cursorPosition = inputEl.selectionStart || 0;
    const digitsBeforeCursor = rawValue
      .slice(0, cursorPosition)
      .replace(/\D/g, "").length;

    const rawDigits = rawValue.replace(/\D/g, "");
    if (rawDigits.length > 12) return;

    setCustomerMoneyInput(rawDigits);

    requestAnimationFrame(() => {
      if (!customerMoneyInputRef.current) return;
      const formatted = formatNumberWithDots(rawDigits);
      let newPos = formatted.length;
      let digitCount = 0;
      for (let i = 0; i < formatted.length; i++) {
        if (/\d/.test(formatted[i])) {
          digitCount++;
        }
        if (digitCount === digitsBeforeCursor) {
          newPos = i + 1;
          break;
        }
      }
      customerMoneyInputRef.current.setSelectionRange(newPos, newPos);
    });
  };

  const handleClearCustomerMoney = () => {
    setIsCustomCustomerMoney(true);
    setCustomerMoneyInput("");
    customerMoneyInputRef.current?.focus();
  };

  const handleSetExactMoney = () => {
    setIsCustomCustomerMoney(false);
    setCustomerMoneyInput("");
  };

  const handleSelectCashSuggestion = (amount: number) => {
    setIsCustomCustomerMoney(true);
    setCustomerMoneyInput(String(amount));
  };

  const handleCheckout = () => {
    if (cart.length === 0 || createOrderMutation.isPending) return;

    if (paymentMethod === "cash" && effectiveCustomerMoney < total) {
      addNotification({
        type: "error",
        title: "Tiền khách đưa chưa đủ",
        message: `Còn thiếu ${formatCurrency(total - effectiveCustomerMoney)}.`,
      });
      return;
    }

    const paymentLabel =
      PAYMENT_METHODS.find((method) => method.id === paymentMethod)?.label ??
      "Tiền mặt";

    createOrderMutation.mutate(
      {
        data: {
          customerName: "Khách lẻ tại quầy",
          note: `POS - Thanh toán ${paymentLabel.toLowerCase()}`,
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.price,
          })),
        },
      },
      {
        onSuccess: (response) => {
          const savedOrder = response.data;
          const orderNumber =
            savedOrder?.orderCode || `HD-${Date.now().toString().slice(-6)}`;
          const newOrder: PosOrder = {
            orderCode: orderNumber,
            createdAt: savedOrder?.createdAt
              ? new Date(savedOrder.createdAt)
              : new Date(),
            items: [...cart],
            subtotal,
            discountType,
            discountValue,
            discountAmount,
            taxRate,
            taxAmount,
            total,
            paymentMethod,
            customerMoney:
              paymentMethod === "cash" ? effectiveCustomerMoney : total,
            changeMoney,
            cashierName: username || "Thu ngân",
          };

          setCompletedOrder(newOrder);
          setCart([]);
          setIsCustomCustomerMoney(false);
          setCustomerMoneyInput("");
          setDiscountValue(0);
        },
      },
    );
  };

  const handleStartNewOrder = () => {
    setCompletedOrder(null);
    setCart([]);
    setIsCustomCustomerMoney(false);
    setCustomerMoneyInput("");
    setDiscountValue(0);
    setPaymentMethod("cash");
  };

  const isFiltered = Boolean(searchQuery.trim() || selectedCategoryId !== null);
  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategoryId(null);
  };

  const catalog = (
    <Panel
      className={cn(
        "flex-1",
        mobileTab === "cart" ? "hidden lg:flex" : "flex",
      )}
    >
      {/* Toolbar */}
      <div className="shrink-0 space-y-2.5 border-b border-border bg-muted/20 p-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Tìm tên hoặc mã SKU sản phẩm..."
            ariaLabel="Tìm sản phẩm trong danh mục bán hàng"
            className="sm:max-w-none sm:flex-1"
          />

          <form
            onSubmit={handleBarcodeSubmit}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1 sm:flex-initial">
              <ScanBarcode
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="text"
                value={barcodeInput}
                onChange={(event) => setBarcodeInput(event.target.value)}
                placeholder="Quét mã vạch..."
                aria-label="Ô nhập mã vạch"
                className="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 font-mono text-sm text-foreground shadow-2xs transition-colors placeholder:font-sans placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-52"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={() => setIsScannerOpen(true)}
              className="h-9 shrink-0 gap-2 px-2.5"
              title="Mở camera quét mã vạch / QR"
              aria-label="Mở camera quét mã vạch"
            >
              <ScanBarcode className="size-4" />
              <span className="hidden sm:inline">Camera</span>
            </Button>
          </form>
        </div>

        {/* Category chips */}
        <div
          role="group"
          aria-label="Lọc sản phẩm theo danh mục"
          className="scrollbar-none -mx-1 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-1 pb-0.5 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            onClick={() => setSelectedCategoryId(null)}
            aria-pressed={selectedCategoryId === null}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
              selectedCategoryId === null
                ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
            )}
          >
            Tất cả
            <span
              className={cn(
                "rounded px-1 font-mono text-[10px] tabular-nums",
                selectedCategoryId === null
                  ? "bg-primary-foreground/15"
                  : "bg-muted",
              )}
            >
              {allProducts.length}
            </span>
          </button>

          {categories.map((category) => {
            const isActive = selectedCategoryId === category.id;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setSelectedCategoryId(category.id)}
                aria-pressed={isActive}
                className={cn(
                  "shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  isActive
                    ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                    : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {category.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Product grid */}
      <div className="min-h-0 flex-1 overflow-y-auto bg-muted/10 p-3">
        {productsQuery.isLoading ? (
          <ProductGridSkeleton />
        ) : productsQuery.isError ? (
          <ErrorState
            title="Không tải được danh mục sản phẩm"
            message="Không thể lấy danh sách sản phẩm từ máy chủ WMS. Kiểm tra kết nối tới Backend rồi thử lại."
            onRetry={() => productsQuery.refetch()}
            isRetrying={productsQuery.isFetching}
            className="my-4 bg-card"
          />
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            title="Không tìm thấy sản phẩm"
            description="Thử từ khóa khác hoặc bỏ bộ lọc danh mục để xem toàn bộ hàng hóa đang bán."
            isFiltered={isFiltered}
            onResetFilter={resetFilters}
            className="my-4 bg-card"
          />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 min-[1700px]:grid-cols-4">
            {filteredProducts.map((product) => {
              const baseUnit =
                product.productUnits?.find((unit) => unit.isBaseUnit) ||
                product.productUnits?.[0];
              const price = baseUnit?.price ?? 0;
              const unitName = baseUnit?.unit?.name || "Đơn vị";
              const totalUnits = product.productUnits?.length || 0;
              const imageUrl = baseUnit?.imageUrl || product.imageUrl;

              const cartQty = cart
                .filter((item) => item.productId === product.id)
                .reduce((sum, item) => sum + item.quantity, 0);

              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addToCart(product)}
                  aria-label={`Thêm ${product.name} vào đơn`}
                  className={cn(
                    "group relative flex flex-col rounded-xl border bg-card p-3 text-left shadow-2xs transition-all",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    cartQty > 0
                      ? "border-primary/50 bg-primary/5 ring-1 ring-primary/20"
                      : "border-border hover:border-primary/40 hover:shadow-sm",
                  )}
                >
                  {cartQty > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-primary font-mono text-[10px] font-bold tabular-nums text-primary-foreground shadow-xs ring-2 ring-card">
                      {cartQty}
                    </span>
                  )}

                  <div className="flex items-start gap-2.5">
                    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary/10 text-primary">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt=""
                          loading="lazy"
                          className="size-full object-cover"
                        />
                      ) : (
                        <Package className="size-5" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary">
                        {product.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="truncate font-mono text-[10px] text-muted-foreground">
                          {product.sku}
                        </span>
                        {totalUnits > 1 && (
                          <Badge
                            variant="neutral"
                            className="gap-0.5 px-1 py-0 text-[10px] font-normal"
                          >
                            <Layers className="size-2.5" aria-hidden="true" />
                            {totalUnits} ĐV
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex items-baseline justify-between gap-2 pt-2.5">
                    <span className="font-mono text-sm font-bold tabular-nums text-primary">
                      {formatCurrency(price)}
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                      /{unitName}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile cart summary bar */}
      {cart.length > 0 && (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-card px-3 py-2 lg:hidden">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-bold tabular-nums text-primary">
              {cartCount}
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] text-muted-foreground">
                Tổng cộng
              </span>
              <span className="font-mono text-sm font-bold tabular-nums text-primary">
                {formatCurrency(total)}
              </span>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => setMobileTab("cart")}
            className="gap-1.5"
          >
            Xem giỏ hàng
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      )}
    </Panel>
  );

  const ticket = (
    <Panel
      className={cn(
        "lg:w-[380px] lg:shrink-0 xl:w-[420px]",
        mobileTab === "catalog" ? "hidden lg:flex" : "flex",
      )}
    >
      {/* Ticket header */}
      <SectionHeader>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShoppingBag className="size-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-sm font-semibold text-foreground">
                Đơn hiện tại
              </h2>
              {cartCount > 0 && (
                <Badge variant="secondary" className="font-mono text-[10px]">
                  {cartCount} món
                </Badge>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">
              Thu ngân: {username || "Chưa đăng nhập"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {cart.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={holdOrder}
              className="gap-1.5 px-2 text-xs text-muted-foreground"
              title="Lưu tạm đơn để xử lý đơn khác"
            >
              <PauseCircle className="size-3.5" />
              <span className="hidden sm:inline">Lưu tạm</span>
            </Button>
          )}

          {cart.length > 0 && (
            <ConfirmationDialog
              icon="danger"
              title="Xóa toàn bộ đơn hàng?"
              body="Tất cả sản phẩm trong đơn hiện tại sẽ bị gỡ bỏ. Thao tác này không thể hoàn tác."
              cancelButtonText="Giữ lại"
              isDone={cart.length === 0}
              confirmButton={
                <Button variant="destructive" size="sm" onClick={clearCart}>
                  Xóa đơn
                </Button>
              }
              triggerButton={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  title="Xóa toàn bộ đơn hàng"
                  aria-label="Xóa toàn bộ đơn hàng"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              }
            />
          )}
        </div>
      </SectionHeader>

      {/* Held orders */}
      {heldOrders.length > 0 && (
        <div className="shrink-0 border-b border-border bg-warning/10 px-3 py-1.5">
          <div className="scrollbar-none flex items-center gap-2 overflow-x-auto">
            <span className="whitespace-nowrap text-[11px] font-semibold text-warning">
              Đơn tạm ({heldOrders.length})
            </span>
            {heldOrders.map((hold) => (
              <button
                key={hold.id}
                type="button"
                onClick={() => resumeHoldOrder(hold.id)}
                className="shrink-0 rounded-md border border-warning/40 bg-card px-2 py-0.5 font-mono text-[10px] font-medium text-foreground transition-colors hover:bg-warning/10"
                title={`Mở lại đơn tạm ${hold.id}`}
              >
                {hold.id} · {hold.time}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Cart lines */}
      <div
        className={cn(
          "min-h-0 flex-1 overflow-y-auto px-3.5",
          cart.length === 0 && "flex items-center justify-center",
        )}
      >
        {cart.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Đơn hàng đang trống"
            description="Chọn sản phẩm ở danh mục bên trái, hoặc quét mã vạch để thêm nhanh vào đơn."
            className="border-0 bg-transparent px-2 py-4"
          />
        ) : (
          <ul className="divide-y divide-border">
            {cart.map((item) => {
              const units = item.product.productUnits || [];

              return (
                <li key={item.id} className="py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-foreground">
                        {item.product.name}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                        <span className="font-mono">{item.sku}</span>
                        <span aria-hidden="true">•</span>
                        <span className="font-mono tabular-nums">
                          {formatCurrency(item.price)}
                        </span>
                      </p>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFromCart(item.id)}
                      className="size-7 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Xóa ${item.product.name} khỏi đơn`}
                      title="Xóa khỏi đơn"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    {units.length > 1 ? (
                      <select
                        value={item.unitId}
                        onChange={(event) =>
                          changeCartItemUnit(
                            item.id,
                            Number(event.target.value),
                          )
                        }
                        aria-label={`Đơn vị tính của ${item.product.name}`}
                        className="h-8 w-[104px] shrink-0 cursor-pointer rounded-md border border-input bg-card px-1.5 text-[11px] font-medium text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {units.map((unit) => {
                          const unitId = unit.unit?.id || unit.id;
                          return (
                            <option key={unitId} value={unitId}>
                              {unit.unit?.name || "ĐV"}
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <span className="rounded-md border border-border bg-muted/50 px-2 py-1 text-[11px] font-medium text-muted-foreground">
                        {item.unitName}
                      </span>
                    )}

                    <div className="inline-flex shrink-0 items-center overflow-hidden rounded-md border border-input bg-card">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -1)}
                        aria-label={`Giảm số lượng ${item.product.name}`}
                        className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        inputMode="numeric"
                        value={item.quantity}
                        onChange={(event) =>
                          setExactQuantity(
                            item.id,
                            parseInt(event.target.value, 10),
                          )
                        }
                        onFocus={(event) => event.target.select()}
                        aria-label={`Số lượng ${item.product.name}`}
                        className="h-8 w-10 border-x border-input bg-transparent text-center font-mono text-xs font-semibold tabular-nums text-foreground focus-visible:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, 1)}
                        aria-label={`Tăng số lượng ${item.product.name}`}
                        className="flex size-8 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>

                    <span className="min-w-16 shrink-0 text-right font-mono text-[13px] font-bold tabular-nums text-foreground">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Payment & totals */}
      <div className="shrink-0 space-y-2.5 border-t border-border bg-muted/30 p-3.5">
        <div className="space-y-1 text-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span>
              Tạm tính{" "}
              {cartCount > 0 && (
                <span className="font-mono tabular-nums">({cartCount})</span>
              )}
            </span>
            <span className="font-mono font-medium tabular-nums text-foreground">
              {formatCurrency(subtotal)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Chiết khấu</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setDiscountType((type) =>
                    type === "percent" ? "fixed" : "percent",
                  )
                }
                className="rounded border border-border bg-card px-1.5 py-0.5 text-[10px] font-semibold text-primary transition-colors hover:bg-accent"
                title="Đổi kiểu chiết khấu (phần trăm / số tiền)"
              >
                {discountType === "percent" ? "%" : "₫"}
              </button>
              <input
                type="number"
                min={0}
                max={discountType === "percent" ? 100 : subtotal}
                value={discountValue || ""}
                onChange={(event) =>
                  setDiscountValue(Number(event.target.value))
                }
                onFocus={(event) => event.target.select()}
                placeholder="0"
                aria-label="Giá trị chiết khấu"
                className="h-7 w-16 rounded border border-input bg-card px-1.5 text-right font-mono text-xs tabular-nums text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
              <span className="w-20 text-right font-mono text-[11px] font-semibold tabular-nums text-success">
                -{formatCurrency(discountAmount)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-border pt-2">
          <span className="text-sm font-semibold text-foreground">
            Khách phải trả
          </span>
          <span className="font-mono text-xl font-bold tabular-nums text-primary">
            {formatCurrency(total)}
          </span>
        </div>

        {/* Payment method */}
        <div
          role="group"
          aria-label="Hình thức thanh toán"
          className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-card p-1"
        >
          {PAYMENT_METHODS.map((method) => {
            const Icon = method.icon;
            const isActive = paymentMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                onClick={() => setPaymentMethod(method.id)}
                aria-pressed={isActive}
                title={method.label}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span className="truncate">{method.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {paymentMethod === "cash" && (
          <div className="space-y-2 rounded-lg border border-border bg-card p-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="pos-customer-money-input"
                className="text-[11px] font-semibold text-foreground"
              >
                Tiền khách đưa
              </label>

              <div className="relative flex items-center">
                <input
                  id="pos-customer-money-input"
                  ref={customerMoneyInputRef}
                  type="text"
                  inputMode="numeric"
                  value={displayCustomerMoney}
                  onChange={handleCustomerMoneyChange}
                  onFocus={handleCustomerMoneyFocus}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleCheckout();
                    } else if (event.key === "Escape") {
                      event.preventDefault();
                      handleSetExactMoney();
                    }
                  }}
                  placeholder="0"
                  className="h-9 w-36 rounded-md border border-input bg-card pl-2 pr-12 text-right font-mono text-sm font-semibold tabular-nums text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <span className="pointer-events-none absolute right-2 select-none text-[11px] font-medium text-muted-foreground">
                  ₫
                </span>
                {isCustomCustomerMoney && customerMoneyInput !== "" && (
                  <button
                    type="button"
                    onClick={handleClearCustomerMoney}
                    aria-label="Xóa số tiền khách đưa"
                    title="Xóa nhanh để nhập lại"
                    className="absolute right-6 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
            </div>

            {total > 0 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleSetExactMoney}
                  className={cn(
                    "rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition-colors",
                    !isCustomCustomerMoney || effectiveCustomerMoney === total
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground",
                  )}
                  title="Khách đưa vừa đúng số tiền"
                >
                  Đủ tiền
                </button>

                {cashSuggestions.map((amount) => {
                  const isSelected =
                    isCustomCustomerMoney && effectiveCustomerMoney === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => handleSelectCashSuggestion(amount)}
                      title={`Khách đưa ${formatCurrency(amount)}`}
                      className={cn(
                        "rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums transition-colors",
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-input hover:text-foreground",
                      )}
                    >
                      {formatNumberWithDots(amount)}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              aria-live="polite"
              className="flex items-center justify-between border-t border-border pt-2 text-xs"
            >
              <span className="text-muted-foreground">
                {effectiveCustomerMoney >= total
                  ? "Tiền thừa trả khách"
                  : "Còn thiếu"}
              </span>
              <span
                className={cn(
                  "font-mono font-bold tabular-nums",
                  effectiveCustomerMoney >= total
                    ? "text-[13px] text-success"
                    : "text-xs text-destructive",
                )}
              >
                {effectiveCustomerMoney >= total
                  ? formatCurrency(changeMoney)
                  : formatCurrency(total - effectiveCustomerMoney)}
              </span>
            </div>
          </div>
        )}

        {paymentMethod !== "cash" && (
          <p className="rounded-lg border border-border bg-card px-2.5 py-2 text-[11px] text-muted-foreground">
            Khách thanh toán{" "}
            <span className="font-semibold text-foreground">
              {PAYMENT_METHODS.find((method) => method.id === paymentMethod)
                ?.label ?? ""}
            </span>
            . Sau khi xác nhận, đơn được ghi nhận và tự động trừ tồn kho.
          </p>
        )}

        <Button
          type="button"
          size="lg"
          disabled={cart.length === 0 || createOrderMutation.isPending}
          isLoading={createOrderMutation.isPending}
          onClick={handleCheckout}
          className="h-11 w-full gap-2 font-semibold"
        >
          {!createOrderMutation.isPending && <Receipt className="size-4" />}
          Thanh toán
          <span className="font-mono text-xs font-bold tabular-nums opacity-90">
            ({formatCurrency(total)})
          </span>
        </Button>
      </div>
    </Panel>
  );

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3">
      <div
        role="tablist"
        aria-label="Chuyển giữa danh mục và giỏ hàng"
        className="flex shrink-0 items-center gap-1 rounded-lg border border-border bg-card p-1 lg:hidden"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "catalog"}
          onClick={() => setMobileTab("catalog")}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors",
            mobileTab === "catalog"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <Store className="size-3.5" aria-hidden="true" />
          Chọn hàng
          <span className="font-mono text-[10px] tabular-nums opacity-80">
            ({filteredProducts.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "cart"}
          onClick={() => setMobileTab("cart")}
          className={cn(
            "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors",
            mobileTab === "cart"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
          )}
        >
          <ShoppingBag className="size-3.5" aria-hidden="true" />
          Giỏ hàng
          {cartCount > 0 && (
            <span
              className={cn(
                "rounded px-1 font-mono text-[10px] font-bold tabular-nums",
                mobileTab === "cart"
                  ? "bg-primary-foreground/15"
                  : "bg-muted",
              )}
            >
              {cartCount}
            </span>
          )}
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
        {catalog}
        {ticket}
      </div>

      <PosScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        title="Quét mã bán hàng (POS)"
        description="Quét mã vạch hoặc mã QR để thêm sản phẩm vào đơn hàng"
        preventCloseOnOutsideClick={true}
        onScanSuccess={(code) => handleBarcodeLookup(code)}
      />

      <PosReceiptModal
        order={completedOrder}
        isOpen={Boolean(completedOrder)}
        onClose={() => setCompletedOrder(null)}
        onNewOrder={handleStartNewOrder}
      />
    </div>
  );
};
