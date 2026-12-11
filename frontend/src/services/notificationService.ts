import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { NotificationFeed } from "@/types/notification";

/** Notificações geradas de forma assíncrona pela fila de tarefas do backend. */
export const notificationService = {
  async list(): Promise<NotificationFeed> {
    const { data } = await api.get<NotificationFeed>(ENDPOINTS.notifications.list);
    return { unreadCount: data?.unreadCount ?? 0, items: data?.items ?? [] };
  },

  async markRead(id: string): Promise<void> {
    await api.patch(ENDPOINTS.notifications.read(id));
  },

  async markAllRead(): Promise<void> {
    await api.patch(ENDPOINTS.notifications.readAll);
  },
};
