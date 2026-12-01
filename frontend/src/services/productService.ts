import axios from "axios";
import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import { unwrapList } from "./unwrap";
import type { Id } from "@/types/common";
import type { Product, ProductInput, ProductQuery } from "@/types/product";

function normalizeProduct(raw: Product): Product {
  if (raw.quantity === undefined) return raw;
  const value = Number(raw.quantity ?? raw.quantity ?? 0);
  const stock = Number.isFinite(value) ? Math.max(0, value) : 0;
  return { ...raw, quantity: stock };
}

const normalizeList = (data: unknown): Product[] =>
  unwrapList<Product>(data, ["products"]).map(normalizeProduct);

export const productService = {
  async list(query: ProductQuery = {}): Promise<Product[]> {
    const params = Object.fromEntries(
      Object.entries(query).filter(([, value]) => typeof value === "string" && value.trim() !== ""),
    );
    const { data } = await api.get<unknown>(ENDPOINTS.products.list, { params });
    return normalizeList(data);
  },

  async getByIds(ids: Id[]): Promise<Product[]> {
    const unique = Array.from(new Set(ids.map(String)));
    const results = await Promise.allSettled(unique.map((id) => api.get<Product>(ENDPOINTS.products.byId(id))));

    const found: Product[] = [];
    for (const result of results) {
      if (result.status === "fulfilled") {
        found.push(normalizeProduct(result.value.data));
      } else if (!(axios.isAxiosError(result.reason) && result.reason.response?.status === 404)) {
        throw result.reason;
      }
    }
    return found;
  },

  async getById(id: Id): Promise<Product> {
    const { data } = await api.get<Product>(ENDPOINTS.products.byId(id));
    return normalizeProduct(data);
  },

  async listMine(): Promise<Product[]> {
    const { data } = await api.get<unknown>(ENDPOINTS.products.mine);
    return normalizeList(data);
  },

  async create(input: ProductInput): Promise<Product> {
    const { data } = await api.post<Product>(ENDPOINTS.products.list, input);
    return normalizeProduct(data);
  },

  async update(id: Id, input: ProductInput): Promise<Product> {
    const { data } = await api.put<Product>(ENDPOINTS.products.byId(id), input);
    return normalizeProduct(data);
  },

  async setActive(id: Id, active: boolean): Promise<Product> {
    const { data } = await api.patch<Product>(ENDPOINTS.products.status(id), { active });
    return normalizeProduct(data);
  },

  async setStock(id: Id, stock: number): Promise<Product> {
    const { data } = await api.patch<Product>(ENDPOINTS.products.stock(id), { quantity: stock });
    return normalizeProduct(data);
  },

  async getStock(id: Id): Promise<number> {
    const { data } = await api.get<{ stock?: number; quantity?: number } | number>(ENDPOINTS.products.stock(id));
    if (typeof data === "number") return data;
    return Number(data.stock ?? data.quantity ?? 0);
  },
};
