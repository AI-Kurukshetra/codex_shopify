"use client";

import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { CartItem } from "@/lib/types";

type CartContextValue = {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearStoreCart: (storeId: string) => void;
  getStoreItems: (storeId: string) => CartItem[];
};

const CartContext = createContext<CartContextValue | undefined>(undefined);
const CART_KEY = "store-builder-cart";

const normalizeItem = (item: Partial<CartItem>): CartItem | null => {
  if (!item.product_id || !item.store_id || !item.name) {
    return null;
  }

  const price = Number(item.price);
  const quantity = Math.max(1, Number(item.quantity ?? 1));
  const stock = Math.max(0, Number(item.stock ?? 0));

  return {
    product_id: String(item.product_id),
    store_id: String(item.store_id),
    name: String(item.name),
    image_url: item.image_url ?? null,
    price: Number.isFinite(price) ? price : 0,
    quantity,
    stock
  };
};

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);

  useEffect(() => {
    const raw = window.localStorage.getItem(CART_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Array<Partial<CartItem> & { storeId?: string }>;
        const migrated = parsed
          .map((item) => normalizeItem({ ...item, store_id: item.store_id ?? item.storeId }))
          .filter((item): item is CartItem => Boolean(item));
        setItems(migrated);
      } catch {
        setItems([]);
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      addItem: (newItem) => {
        const normalized = normalizeItem(newItem);
        if (!normalized) {
          return;
        }

        setItems((prev) => {
          const existing = prev.find((item) => item.product_id === normalized.product_id);
          if (existing) {
            return prev.map((item) =>
              item.product_id === normalized.product_id
                ? { ...item, quantity: Math.min(item.stock, item.quantity + normalized.quantity) }
                : item
            );
          }
          return [...prev, normalized];
        });
      },
      updateQuantity: (productId, quantity) => {
        setItems((prev) =>
          prev
            .map((item) => (item.product_id === productId ? { ...item, quantity } : item))
            .filter((item) => item.quantity > 0)
        );
      },
      removeItem: (productId) => {
        setItems((prev) => prev.filter((item) => item.product_id !== productId));
      },
      clearStoreCart: (storeId) => {
        setItems((prev) => {
          const next = prev.filter((item) => String(item.store_id) !== String(storeId));
          return next.length === prev.length ? prev : next;
        });
      },
      getStoreItems: (storeId) => items.filter((item) => String(item.store_id) === String(storeId))
    }),
    [items]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}
