import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import { unwrapList, unwrapOne } from "./unwrap";
import { ARTISAN_SETTABLE_STATUSES, normalizeOrderStatus } from "@/lib/order-status";import type { Id } from "@/types/common";
import type { CreateOrderPayload, Order, OrderItem, OrderStatus } from "@/types/order";

type Raw = Record<string, unknown>;

const num = (value: unknown, fallback = 0): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

function normalizeItem(raw: Raw): OrderItem {
  const product = (raw.product ?? {}) as Raw;
  const artisan = (raw.artisan ?? product.artisan ?? {}) as Raw;
  return {
    productId: (raw.productId ?? product.id) as Id,
    artisanId: (raw.artisanId ?? product.artisanId ?? artisan.id) as Id | undefined,
    productName: typeof raw.productName === "string" ? raw.productName : (product.name as string | undefined),
    quantity: num(raw.quantity, 1),
    unitPrice: num(raw.unitPrice ?? raw.price ?? product.price),
    packed: typeof raw.packed === "boolean" ? raw.packed : undefined,
  };
}

function normalizeOrder(raw: Raw): Order {
  const items = unwrapList<Raw>(raw.items).map(normalizeItem);
  const customer = (raw.customer ?? raw.user ?? raw.buyer ?? {}) as Raw;
  const computedTotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return {
    ...(raw as unknown as Order),
    id: (raw.id ?? raw.orderId ?? raw.code) as Id,
    userId: (raw.userId ?? raw.buyerId ?? customer.id) as Id,
    customerName: String(raw.customerName ?? customer.name ?? ""),
    customerEmail: String(raw.customerEmail ?? customer.email ?? ""),
    status: normalizeOrderStatus(raw.status),
    totalAmount: num(raw.totalAmount ?? raw.total, computedTotal),
    createdAt: String(raw.createdAt ?? raw.created_at ?? new Date().toISOString()),
    items,
  };
}

const toOrder = (data: unknown): Order => normalizeOrder(unwrapOne<Raw>(data, "order"));
const toOrders = (data: unknown): Order[] => unwrapList<Raw>(data, ["orders"]).map(normalizeOrder);

export const orderService = {
  async listMine(): Promise<Order[]> {
    const { data } = await api.get<unknown>(ENDPOINTS.orders.mine);
    return toOrders(data);
  },

  async listForArtisan(): Promise<Order[]> {
    const { data } = await api.get<unknown>(ENDPOINTS.orders.artisan);
    return toOrders(data);
  },

  async getById(id: Id, asArtisan = false): Promise<Order> {
    const url = asArtisan ? ENDPOINTS.orders.artisanById(id) : ENDPOINTS.orders.byId(id);
    const { data } = await api.get<unknown>(url);
    return toOrder(data);
  },

  async finalize(payload: CreateOrderPayload, idempotencyKey: string): Promise<Order> {
    const { data } = await api.post<unknown>(ENDPOINTS.orders.finalize, payload, {
      headers: { "Idempotency-Key": idempotencyKey },
    });
    return toOrder(data);
  },

    async updateStatus(id: Id, status: OrderStatus): Promise<Order> {
    if (!ARTISAN_SETTABLE_STATUSES.includes(status)) {
      throw new Error(`Status "${status}" não pode ser definido pelo artesão.`);
    }
    const { data } = await api.patch<unknown>(ENDPOINTS.orders.artisanStatus(id), { status });
    return toOrder(data);
  },
};