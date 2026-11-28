import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { addToCart, cartTotals, reconcileCart, setQuantity, type AddResult } from "@/lib/cart";
import { hasAuthToken } from "@/services/api";
import { cartService } from "@/services/cartService";
import type { Id } from "@/types/common";
import type { CartItem, Product } from "@/types/product";

export const CART_STORAGE_KEY = "manoa:cart";

/**
 * Espelha a mudança no carrinho do servidor (/cart) quando há sessão. O localStorage continua
 * sendo a fonte da tela (funciona para visitante e offline); falha de rede nunca quebra a compra.
 */
const mirror = (action: () => Promise<unknown>): void => {
  if (!hasAuthToken()) return;
  void action().catch(() => undefined);
};

const same = (a: Id, b: Id) => String(a) === String(b);

interface CartStore {
  items: CartItem[];
  addItem: (product: Product, quantity?: number) => AddResult;
  removeItem: (productId: Id) => void;
  updateQuantity: (productId: Id, quantity: number) => void;
  /** Atualiza snapshots (preço/estoque) e remove/apara o que ficou indisponível. */
  syncWithCatalog: (fresh: Product[]) => void;
  clearCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product, quantity = 1) => {
        const before = get().items;
        const existed = before.some((i) => same(i.product.id, product.id));
        const result = addToCart(before, product, quantity);
        if (result.items !== before) {
          set({ items: result.items });
          const line = result.items.find((i) => same(i.product.id, product.id));
          if (line) {
            mirror(() =>
              existed
                ? cartService.updateItem(product.id, line.quantity)
                : cartService.addItem(product.id, line.quantity),
            );
          }
        }
        return result;
      },

      removeItem: (productId) => {
        set((state) => ({ items: state.items.filter((i) => !same(i.product.id, productId)) }));
        mirror(() => cartService.removeItem(productId));
      },

      updateQuantity: (productId, quantity) => {
        const next = setQuantity(get().items, productId, quantity);
        set({ items: next });
        const line = next.find((i) => same(i.product.id, productId));
        mirror(() => (line ? cartService.updateItem(productId, line.quantity) : cartService.removeItem(productId)));
      },

      syncWithCatalog: (fresh) => set((state) => ({ items: reconcileCart(state.items, fresh) })),

      clearCart: () => {
        set({ items: [] });
        mirror(() => cartService.clear());
      },

      totalItems: () => cartTotals(get().items).totalItems,
      totalPrice: () => cartTotals(get().items).total,
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
      skipHydration: true,
    },
  ),
);
