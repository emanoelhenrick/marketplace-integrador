import type { OrderStatus } from "./order";
import type { User } from "./user";

export interface AdminTopProduct {
  productId: number;
  name: string;
  category: string;
  image: string;
  artisan: string;
  quantitySold: number;
}

export interface AdminStatusCount {
  status: OrderStatus;
  count: number;
}

export interface AdminMetrics {
  period: {
    startDate: string | null;
    endDate: string | null;
  };
  kpis: {
    simulatedSales: number;
    ordersCount: number;
    activeArtisans: number;
  };
  topProducts: AdminTopProduct[];
  statusCounts: AdminStatusCount[];
}

export type AdminUser = User & { active: boolean };