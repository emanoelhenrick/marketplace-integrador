import { DashboardRepository } from "../repositories/dashboard.repository";
import { dashboardPeriodSchema } from "../validators/dashboard.validator";
import { CACHE_KEYS, cache } from "../config/cache";

export class DashboardService {
  constructor(private readonly dashboardRepository = new DashboardRepository()) {}

  /** Indicadores do painel admin com cache (agregações pesadas, consultadas com frequência). */
  async getIndicatorsCached(period?: { startDate?: string; endDate?: string }) {
    const validatedPeriod = dashboardPeriodSchema.parse(period ?? {});
    return cache.getOrSet(CACHE_KEYS.dashboardIndicators(validatedPeriod), () =>
      this.getIndicators(validatedPeriod)
    );
  }

  async getIndicators(period?: { startDate?: string; endDate?: string }) {
    const { start, end } = this.validatePeriod(period);

    const orderWhere = {
      status: { not: "cancelled" as const },
      createdAt:
        start || end
          ? {
              ...(start ? { gte: start } : {}),
              ...(end ? { lte: end } : {}),
            }
          : undefined,
    };

    const {
      salesAggregate,
      ordersCount,
      activeArtisans,
      topProducts,
      statusCounts,
      products,
    } = await this.dashboardRepository.getMetrics(orderWhere);
    const productsById = new Map(products.map((product) => [product.id, product]));

    return {
      period: {
        startDate: start?.toISOString() ?? null,
        endDate: end?.toISOString() ?? null,
      },
      kpis: {
        simulatedSales: Number(salesAggregate._sum.totalAmount ?? 0),
        ordersCount,
        activeArtisans,
      },
      topProducts: topProducts.map((item) => ({
        productId: item.productId,
        name: productsById.get(item.productId)?.name ?? "Produto",
        category: productsById.get(item.productId)?.category ?? null,
        image: productsById.get(item.productId)?.image ?? null,
        artisan: productsById.get(item.productId)?.artisan ?? null,
        quantitySold: item._sum.quantity ?? 0,
      })),
      statusCounts: statusCounts.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
    };
  }

  private validatePeriod(period?: { startDate?: string; endDate?: string }) {
    const validatedPeriod = dashboardPeriodSchema.parse(period ?? {});

    const start = validatedPeriod.startDate
      ? this.parseDate(validatedPeriod.startDate)
      : undefined;
    const end = validatedPeriod.endDate
      ? this.parseDate(validatedPeriod.endDate, true)
      : undefined;

    return { start, end };
  }

  private parseDate(value: string, endOfDay = false) {
    const parsed = new Date(value);

    if (endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      parsed.setUTCHours(23, 59, 59, 999);
    }

    if (!endOfDay && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      parsed.setUTCHours(0, 0, 0, 0);
    }

    return parsed;
  }
}
