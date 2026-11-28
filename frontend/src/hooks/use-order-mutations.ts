"use client";

import { useState } from "react";
import { parseApiError } from "@/services/errors";
import { formatOrderId } from "@/lib/format";
import { ORDER_STATUS_LABEL } from "@/lib/order-status";
import { toast } from "@/store/toast";
import { orderService } from "@/services/orderService";
import type { Order, OrderStatus } from "@/types/order";


export function useOrderMutations(order: Order, onUpdated: (order: Order) => void) {
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<Order>, title: string, description?: string): Promise<Order | null> => {
    setBusy(true);
    try {
      const updated = await action();
      onUpdated(updated);
      toast.success(title, { description });
      return updated;
    } catch (err) {
      const info = parseApiError(err);
      toast.error("Não foi possível atualizar o pedido", {
        description: info.status === 403 ? "Você não tem permissão para esta ação." : info.message,
      });
      return null;
    } finally {
      setBusy(false);
    }
  };

  const changeStatus = (status: OrderStatus) =>
    run(
      () => orderService.updateStatus(order.id, status),
      `Pedido ${formatOrderId(order.id)} atualizado`,
      `Novo status: ${ORDER_STATUS_LABEL[status]}`,
    );

   return {
    busy,
    changeStatus,
    prepare: () => changeStatus("processing"),
    pack: () => changeStatus("shipped"),
  };
}
