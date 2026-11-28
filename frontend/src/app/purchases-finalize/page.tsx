"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import { PageLoading } from "@/components/common/page-state";
import { LAST_ORDER_KEY } from "@/lib/constants";

/**
 * /purchases-finalize: abre a confirmação do último pedido gerado neste navegador.
 * Sem pedido recente, leva a "Meus pedidos".
 */
export default function PurchasesFinalizePage() {
  const router = useRouter();

  useEffect(() => {
    let lastOrder: string | null = null;
    try {
      lastOrder = sessionStorage.getItem(LAST_ORDER_KEY);
    } catch {
      lastOrder = null;
    }
    router.replace(lastOrder ? `/purchases-finalize/${lastOrder}?novo=1` : "/orders");
  }, [router]);

  return <PageLoading label="Abrindo seu pedido..." />;
}
