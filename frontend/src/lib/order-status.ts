import type { UserRole } from "@/types/user";
import type { OrderStatus } from "@/types/order";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Aguardando pagamento",
  paid: "Aguardando Envio",
  processing: "Em preparo",
  shipped: "Enviado",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  pending:
    "bg-warning-soft text-warning-foreground border border-warning-border",
  paid: "bg-success-soft text-success-foreground border border-success-border",
  processing: "bg-gold/15 text-foreground border border-gold/30",
  shipped:
    "bg-info-soft text-info-foreground border border-info-border",
  delivered: "bg-forest/15 text-forest border border-forest/40",
  cancelled:
    "bg-danger-soft text-danger-foreground border border-danger-border",
};

export const ORDER_STATUS_FLOW: OrderStatus[] = ["paid", "processing", "shipped", "delivered"];

export function nextOrderStatus(current: OrderStatus): OrderStatus | null {
  const idx = ORDER_STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx === ORDER_STATUS_FLOW.length - 1) return null;
  return ORDER_STATUS_FLOW[idx + 1];
}

export const PAID_STATUSES: OrderStatus[] = ["paid", "processing", "shipped", "delivered"];

const STATUS_ALIASES: Record<string, OrderStatus> = {
  pending: "paid",
  pendente: "paid",
  awaiting_payment: "paid",
  aguardando_pagamento: "paid",
  paid: "paid",
  pago: "paid",
  confirmed: "paid",
  processing: "processing",
  em_preparo: "processing",
  awaiting_shipment: "paid",
  awaiting_shipping: "paid",
  aguardando_envio: "paid",
  shipped: "shipped",
  enviado: "shipped",
  delivered: "delivered",
  entregue: "delivered",
  cancelled: "cancelled",
  canceled: "cancelled",
  cancelado: "cancelled",
};

export function normalizeOrderStatus(raw: unknown): OrderStatus {
  const key = String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return STATUS_ALIASES[key] ?? "paid";
}

export const ARTISAN_SETTABLE_STATUSES: readonly OrderStatus[] = ["pending", "processing", "shipped"];

export function allowedTransitions(role: UserRole | null, current: OrderStatus): OrderStatus[] {
  if (role !== "artisan") return [];
  if (current === "paid") return ["processing"];
  if (current === "processing") return ["shipped"];
  return [];
}

export const canArtisanPack = (status: OrderStatus): boolean => status === "paid" || status === "processing";