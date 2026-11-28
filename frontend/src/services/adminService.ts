import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import { unwrapList } from "./unwrap";
import { normalizeOrderStatus } from "@/lib/order-status";
import type { AdminMetrics, AdminUser } from "@/types/admin";
import type { Id } from "@/types/common";
import type { OrderStatus } from "@/types/order";

type Raw = Record<string, unknown>;

const num = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const pick = (raw: Raw, ...keys: string[]): unknown =>
  keys.map((k) => raw[k]).find((v) => v !== undefined);

function toStatusCounts(value: unknown): AdminMetrics["ordersByStatus"] {
  const counts: Partial<Record<OrderStatus, number>> = {};
  const add = (status: unknown, qty: unknown) => {
    const key = normalizeOrderStatus(status);
    counts[key] = (counts[key] ?? 0) + num(qty);
  };
  if (Array.isArray(value)) {
    (value as Raw[]).forEach((row) =>
      add(row.status, row.count ?? row.total ?? row.quantity),
    );
  } else if (value && typeof value === "object") {
    Object.entries(value as Raw).forEach(([status, qty]) => add(status, qty));
  }
  return counts;
}

function toMetrics(data: unknown): AdminMetrics {
  const raw = (data && typeof data === "object" ? data : {}) as Raw;
  const kpis = (raw.kpis && typeof raw.kpis === "object" ? raw.kpis : {}) as Raw;
  const top = unwrapList<Raw>(pick(raw, "topProducts", "bestSellers"));

  return {
    revenue: num(
      pick(kpis, "simulatedSales", "revenue", "totalRevenue", "totalSales") ??
        pick(raw, "revenue", "totalRevenue", "totalSales", "gmv"),
    ),
    ordersTotal: num(
      pick(kpis, "ordersCount", "ordersTotal", "totalOrders", "orders") ??
        pick(raw, "ordersTotal", "totalOrders", "orders"),
    ),
    ordersByStatus: toStatusCounts(
      pick(raw, "ordersByStatus", "statusCounts", "orderStatus"),
    ),
    activeUsers: num(
      pick(kpis, "activeUsers", "totalUsers", "users") ??
        pick(raw, "activeUsers", "totalUsers", "users"),
    ),
    activeArtisans: num(
      pick(kpis, "activeArtisans", "totalArtisans", "artisans") ??
        pick(raw, "activeArtisans", "totalArtisans", "artisans"),
    ),
    activeProducts: num(
      pick(kpis, "activeProducts", "totalProducts", "products") ??
        pick(raw, "activeProducts", "totalProducts", "products"),
    ),
    topProducts: top.map((p) => {
      const qty = num(p.quantitySold ?? p.qty ?? p.quantity ?? p.sold);
      return {
        productId: (p.productId ?? p.id) as Id,
        name: String(p.name ?? `Produto #${p.productId ?? p.id}`),
        qty,
        revenue: num(p.revenue ?? p.total),
      };
    }),
  };
}

export const adminService = {
  async getMetrics(): Promise<AdminMetrics> {
    const { data } = await api.get<unknown>(ENDPOINTS.admin.dashboard);
    return toMetrics(data);
  },

  async listUsers(): Promise<AdminUser[]> {
    const { data } = await api.get<unknown>(ENDPOINTS.users.list);
    return unwrapList<AdminUser>(data, ["users"]);
  },

  async setUserActive(id: Id, active: boolean): Promise<AdminUser> {
    const { data } = await api.patch<AdminUser>(ENDPOINTS.users.status(id), {
      active,
    });
    return data;
  },
};