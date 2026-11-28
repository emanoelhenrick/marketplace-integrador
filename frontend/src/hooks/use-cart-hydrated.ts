"use client";

import { useSyncExternalStore } from "react";
import { useCartStore } from "@/store/cartStore";

/** true depois que o carrinho foi lido do localStorage (sempre false no servidor). */
export function useCartHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useCartStore.persist.onFinishHydration(onChange),
    () => useCartStore.persist.hasHydrated(),
    () => false,
  );
}
