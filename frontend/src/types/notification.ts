export interface AppNotification {
  id: string;
  type: "order.created" | "order.status_changed" | string;
  title: string;
  message: string;
  orderId: string | null;
  read: boolean;
  createdAt: string;
}

export interface NotificationFeed {
  unreadCount: number;
  items: AppNotification[];
}
