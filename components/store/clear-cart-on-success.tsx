"use client";

import { useEffect } from "react";
import { useCart } from "@/components/store/cart-context";

export function ClearCartOnSuccess({ storeId }: { storeId: string }) {
  const { clearStoreCart } = useCart();

  useEffect(() => {
    clearStoreCart(storeId);
  }, [clearStoreCart, storeId]);

  return null;
}
