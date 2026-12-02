import { Prisma } from "@prisma/client";
import { prisma } from "../prisma";

export class DashboardRepository {
  async getMetrics(orderWhere: Prisma.OrderWhereInput) {
    const [
      salesAggregate,
      ordersCount,
      activeArtisans,
      topProducts,
      statusCounts,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: orderWhere,
        _sum: { totalAmount: true },
      }),
      prisma.order.count({ where: orderWhere }),
      prisma.user.count({
        where: { role: "artisan", active: true },
      }),
      prisma.orderItem.groupBy({
        by: ["productId"],
        where: { order: orderWhere },
        _sum: { quantity: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
      prisma.order.groupBy({
        by: ["status"],
        where: orderWhere,
        _count: { _all: true },
      }),
    ]);

    const productIds = topProducts.map((item) => item.productId);
    const products = productIds.length
      ? await prisma.product.findMany({
          where: { id: { in: productIds } },
          select: {
            id: true,
            name: true,
            category: true,
            image: true,
            artisan: true,
          },
        })
      : [];

    return {
      salesAggregate,
      ordersCount,
      activeArtisans,
      topProducts,
      statusCounts,
      products,
    };
  }
}
