"use client";

import { CheckCircle2, Loader2, PackageOpen, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useOrderMutations } from "@/hooks/use-order-mutations";
import { itemsOfArtisan } from "@/lib/metrics";
import type { Order } from "@/types/order";

interface ActionProps {
  order: Order;
  onUpdated: (order: Order) => void;
}

export function ArtisanOrderActions({ order, artisanId, onUpdated }: ActionProps & { artisanId: number | string }) {
  const { busy, prepare, pack } = useOrderMutations(order, onUpdated);
  const mine = itemsOfArtisan(order, artisanId);

  if (order.status === "cancelled" || mine.length === 0) return null;

  if (order.status === "shipped" || order.status === "delivered") {
    return (
      <Card>
        <CardContent className="p-5 flex items-center gap-2 text-sm text-forest font-medium">
          <CheckCircle2 className="w-5 h-5" /> As peças deste pedido já foram enviadas.
        </CardContent>
      </Card>
    );
  }

  if (order.status === "processing") {
    return (
      <Card>
        <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="text-sm">Embale suas peças com a caixa reforçada e o selo de autenticidade.</p>
          <Button onClick={pack} disabled={busy} className="py-4 cursor-pointer flex items-center gap-2">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Truck className="w-4 h-4" />}
            Marcar como enviado
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <p className="text-sm">Novo pedido pago. Comece o preparo das suas peças.</p>
        <Button onClick={prepare} disabled={busy} className="py-4 cursor-pointer flex items-center gap-2">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <PackageOpen className="w-4 h-4" />}
          Iniciar preparo
        </Button>
      </CardContent>
    </Card>
  );
}