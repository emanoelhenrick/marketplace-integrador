import { prisma } from "../prisma";
import { PrismaClientOrTransaction } from "./repository.types";

export type CreateNotificationInput = {
  userId: string;
  type: string;
  title: string;
  message: string;
  orderId?: string | null;
};

export class NotificationRepository {
  async createMany(
    notifications: CreateNotificationInput[],
    client: PrismaClientOrTransaction = prisma
  ) {
    if (notifications.length === 0) return { count: 0 };
    return client.notification.createMany({ data: notifications });
  }

  async listByUser(userId: string, limit = 20) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async countUnread(userId: string) {
    return prisma.notification.count({ where: { userId, read: false } });
  }

  async markRead(id: string, userId: string) {
    const result = await prisma.notification.updateMany({
      where: { id, userId },
      data: { read: true },
    });
    return result.count === 1;
  }

  async markAllRead(userId: string) {
    const result = await prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return result.count;
  }
}
