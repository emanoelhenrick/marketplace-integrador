import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import { unwrapList } from "./unwrap";
import type { Id } from "@/types/common";

export interface RemoteCartLine {
  productId: Id;
  quantity: number;
}

function toLines(data: unknown): RemoteCartLine[] {
  const source =
    data && typeof data === "object" && !Array.isArray(data) && "cart" in data
      ? (data as { cart: unknown }).cart
      : data;

  return unwrapList<Record<string, unknown>>(source, ["items", "products"])
    .map((line) => {
      const product = (line.product ?? {}) as Record<string, unknown>;
      return {
        productId: (line.productId ?? product.id ?? line.id) as Id,
        quantity: Number(line.quantity ?? line.qty ?? 0),
      };
    })
    .filter((l) => l.productId !== undefined && l.productId !== null && Number.isInteger(l.quantity) && l.quantity > 0);
}

/** Carrinho do comprador no servidor (GET/DELETE /cart e /cart/items). */
export const cartService = {
  async get(): Promise<RemoteCartLine[]> {
    const { data } = await api.get<unknown>(ENDPOINTS.cart.root);
    return toLines(data);
  },

  async clear(): Promise<void> {
    await api.delete(ENDPOINTS.cart.root);
  },

  async addItem(productId: Id, quantity: number): Promise<void> {
    await api.post(ENDPOINTS.cart.items, { productId, quantity });
  },

  async updateItem(productId: Id, quantity: number): Promise<void> {
    await api.put(ENDPOINTS.cart.item(productId), { quantity });
  },

  async removeItem(productId: Id): Promise<void> {
    await api.delete(ENDPOINTS.cart.item(productId));
  },
};
