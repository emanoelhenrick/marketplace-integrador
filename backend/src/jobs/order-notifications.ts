import { CreateNotificationInput } from "../repositories/notification.repository";

/** Dados mínimos do pedido para montar as notificações (independe do Prisma: fácil de testar). */
export type OrderForNotification = {
  id: string;
  userId: string;
  customerName: string;
  totalAmount: number | string | { toString(): string };
  items: Array<{
    artisanId: string | null;
    quantity: number;
    unitPrice: number | string | { toString(): string };
    product: { name: string };
  }>;
};

export const ORDER_STATUS_LABEL: Record<string, string> = {
  pending: "aguardando pagamento",
  paid: "pago",
  processing: "em preparação",
  shipped: "enviado",
  delivered: "entregue",
  cancelled: "cancelado",
};

const brl = (value: number) =>
  value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/**
 * Pedido criado: uma notificação para o comprador e uma para cada artesão
 * envolvido, apenas com as peças dele e o subtotal correspondente.
 */
export function buildOrderCreatedNotifications(
  order: OrderForNotification
): CreateNotificationInput[] {
  const notifications: CreateNotificationInput[] = [
    {
      userId: order.userId,
      type: "order.created",
      title: `Pedido #${order.id} confirmado`,
      message: `Recebemos seu pedido de ${brl(Number(order.totalAmount))}. Avisaremos a cada mudança de status.`,
      orderId: order.id,
    },
  ];

  const itemsByArtisan = new Map<string, OrderForNotification["items"]>();
  for (const item of order.items) {
    if (!item.artisanId) continue;
    const items = itemsByArtisan.get(item.artisanId) ?? [];
    items.push(item);
    itemsByArtisan.set(item.artisanId, items);
  }

  for (const [artisanId, items] of itemsByArtisan) {
    const pieces = items.reduce((total, item) => total + item.quantity, 0);
    const subtotal = items.reduce(
      (total, item) => total + Number(item.unitPrice) * item.quantity,
      0
    );
    const names = items.map((item) => `${item.quantity}x ${item.product.name}`).join(", ");

    notifications.push({
      userId: artisanId,
      type: "order.created",
      title: `Novo pedido #${order.id}`,
      message: `${order.customerName} comprou ${pieces} peça(s): ${names}. Subtotal ${brl(subtotal)}.`,
      orderId: order.id,
    });
  }

  return notifications;
}

export function buildOrderStatusChangedNotification(
  order: Pick<OrderForNotification, "id" | "userId">,
  status: string
): CreateNotificationInput {
  return {
    userId: order.userId,
    type: "order.status_changed",
    title: `Pedido #${order.id} ${ORDER_STATUS_LABEL[status] ?? status}`,
    message: `O status do seu pedido mudou para "${ORDER_STATUS_LABEL[status] ?? status}".`,
    orderId: order.id,
  };
}
