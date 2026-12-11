import { create } from "zustand";

import type { Product, ProductUnit } from "@/types/api";

export type ShopCartItem = {
  lineId: string;
  productId: number;
  productName: string;
  productImageUrl?: string;
  sku: string;
  unitId: number;
  unitName: string;
  price: number;
  quantity: number;
};

type ShopCartState = {
  items: ShopCartItem[];
  wishlistIds: number[];
  addItem: (
    product: Product,
    selectedUnit?: ProductUnit,
    quantity?: number,
  ) => void;
  updateQuantity: (lineId: string, quantity: number) => void;
  removeItem: (lineId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: number) => void;
};

const CART_STORAGE_KEY = "wms_shop_cart_v1";
const WISHLIST_STORAGE_KEY = "wms_shop_wishlist_v1";

const loadJsonArray = <T,>(key: string): T[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveJson = (key: string, value: unknown) => {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(key, JSON.stringify(value));
  }
};

export const useShopCartStore = create<ShopCartState>((set) => ({
  items: loadJsonArray<ShopCartItem>(CART_STORAGE_KEY),
  wishlistIds: loadJsonArray<number>(WISHLIST_STORAGE_KEY),

  addItem: (product, selectedUnit, quantity = 1) =>
    set((state) => {
      const unit =
        selectedUnit ??
        product.productUnits?.find((u) => u.isBaseUnit) ??
        product.productUnits?.[0];

      const unitId = unit?.unit?.id ?? 0;
      const unitName = unit?.unit?.name ?? "Đơn vị";
      const price = Number(unit?.price ?? 0);
      const sku = unit?.sku || product.sku;
      const lineId = `${product.id}-${unitId}`;

      const existingIdx = state.items.findIndex((i) => i.lineId === lineId);
      let next: ShopCartItem[];

      if (existingIdx > -1) {
        next = state.items.map((item, idx) =>
          idx === existingIdx
            ? { ...item, quantity: item.quantity + quantity }
            : item,
        );
      } else {
        next = [
          ...state.items,
          {
            lineId,
            productId: product.id,
            productName: product.name,
            productImageUrl: unit?.imageUrl || product.imageUrl,
            sku,
            unitId,
            unitName,
            price,
            quantity,
          },
        ];
      }

      saveJson(CART_STORAGE_KEY, next);
      return { items: next };
    }),

  updateQuantity: (lineId, quantity) =>
    set((state) => {
      const next =
        quantity <= 0
          ? state.items.filter((i) => i.lineId !== lineId)
          : state.items.map((i) =>
              i.lineId === lineId ? { ...i, quantity } : i,
            );
      saveJson(CART_STORAGE_KEY, next);
      return { items: next };
    }),

  removeItem: (lineId) =>
    set((state) => {
      const next = state.items.filter((i) => i.lineId !== lineId);
      saveJson(CART_STORAGE_KEY, next);
      return { items: next };
    }),

  clearCart: () => {
    saveJson(CART_STORAGE_KEY, []);
    set({ items: [] });
  },

  toggleWishlist: (productId) =>
    set((state) => {
      const exists = state.wishlistIds.includes(productId);
      const next = exists
        ? state.wishlistIds.filter((id) => id !== productId)
        : [...state.wishlistIds, productId];
      saveJson(WISHLIST_STORAGE_KEY, next);
      return { wishlistIds: next };
    }),
}));
