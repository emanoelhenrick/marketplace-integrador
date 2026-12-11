import { NotFoundError } from "../errors/business-error";
import { NotificationRepository } from "../repositories/notification.repository";

export class NotificationService {
  constructor(private readonly notificationRepository = new NotificationRepository()) {}

  async listMine(userId: string) {
    const [items, unreadCount] = await Promise.all([
      this.notificationRepository.listByUser(userId),
      this.notificationRepository.countUnread(userId),
    ]);

    return { unreadCount, items };
  }

  async markRead(userId: string, notificationId: string) {
    const updated = await this.notificationRepository.markRead(notificationId, userId);
    if (!updated) throw new NotFoundError("Notificação não encontrada.");
    return { id: notificationId, read: true };
  }

  async markAllRead(userId: string) {
    return { updated: await this.notificationRepository.markAllRead(userId) };
  }
}
