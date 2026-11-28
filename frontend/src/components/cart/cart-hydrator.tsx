"use client";

import { useEffect } from "react";
import { reconcileCart } from "@/lib/cart";
import { cartService } from "@/services/cartService";
import { productService } from "@/services/productService";
import { useAuthStore } from "@/store/authStore";
import { CART_STORAGE_KEY, useCartStore } from "@/store/cartStore";
import type { CartItem } from "@/types/product";

export function CartHydrator() {
  const userId = useAuthStore((s) => s.user?.id);
  const role = useAuthStore((s) => s.user?.role);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      await useCartStore.persist.rehydrate();
      const { items, syncWithCatalog } = useCartStore.getState();
      if (cancelled || items.length === 0) return;
      try {
        syncWithCatalog(await productService.getByIds(items.map((i) => i.product.id)));
      } catch {
      }
    };
    void load();

    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) void useCartStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);

    return () => {
      cancelled = true;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Ao entrar como cliente: junta o carrinho do servidor (GET /cart) com o do navegador.
  useEffect(() => {
    if (!userId || role !== "client") return;
    let cancelled = false;

    const merge = async () => {
      if (!useCartStore.persist.hasHydrated()) await useCartStore.persist.rehydrate();
      try {
        const remote = await cartService.get();
        const local = useCartStore.getState().items;
        if (cancelled) return;

        const wanted = new Map<string, number>();
        remote.forEach((l) => wanted.set(String(l.productId), l.quantity));
        local.forEach((l) =>
          wanted.set(String(l.product.id), Math.max(wanted.get(String(l.product.id)) ?? 0, l.quantity)),
        );
        if (wanted.size === 0) return;

        const fresh = await productService.getByIds([...wanted.keys()]);
        if (cancelled) return;

        const merged: CartItem[] = fresh.map((product) => ({
          product,
          quantity: wanted.get(String(product.id)) ?? 1,
        }));
        const items = reconcileCart(merged, fresh);
        useCartStore.setState({ items });

        // O que só existe (ou é maior) no navegador sobe para o servidor.
        const remoteQty = new Map(remote.map((l) => [String(l.productId), l.quantity]));
        for (const line of items) {
          const before = remoteQty.get(String(line.product.id));
          if (before === line.quantity) continue;
          const send = before === undefined ? cartService.addItem : cartService.updateItem;
          await send(line.product.id, line.quantity).catch(() => undefined);
        }
      } catch {
        // sem rede ou sem permissão: segue só com o carrinho local
      }
    };
    void merge();

    return () => {
      cancelled = true;
    };
  }, [userId, role]);

  return null;
}
