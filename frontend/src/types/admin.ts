import type { OrderStatus } from "./order";
import type { User } from "./user";

export interface AdminTopProduct {
  revenue: number;
  qty: number;
  productId: number | string;
  name: string;
  category?: string | null;
  image?: string | null;
  artisan?: string | null;
  quantitySold?: number;
}

export interface AdminStatusCount {
  status: OrderStatus;
  count: number;
}

export interface AdminMetrics {
  activeArtisans: number;
  activeUsers: number;
  activeProducts: number;
  ordersTotal: number;
  revenue: number;
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  period?: {
    startDate: string | null;
    endDate: string | null;
  };
  kpis?: {
    simulatedSales: number;
    ordersCount: number;
    activeArtisans: number;
  };
  topProducts: AdminTopProduct[];
  statusCounts?: AdminStatusCount[];
}

export type AdminUser = User & { active: boolean };