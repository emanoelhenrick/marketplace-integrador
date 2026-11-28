"use client";

import { useAsync } from "@/hooks/use-async";
import { useSession } from "@/hooks/use-session";
import { isPublished, stockOf } from "@/lib/catalog";
import { canManageArtisan, itemBelongsTo } from "@/lib/permissions";
import { artisansService } from "@/services/artisansService";
import { orderService } from "@/services/orderService";
import type { Id } from "@/types/common";

export function useArtisanPage(id: Id) {
  const { user, isArtisan, isHydrated } = useSession();
  const canManage = canManageArtisan(user, id);
  const isOwner = isArtisan && String(user?.id) === String(id);

  const artisanState = useAsync(() => artisansService.getById(id), [id]);
  const productsState = useAsync(
    async () => {
      const list = await artisansService.listProducts(id);
      return list.filter((p) => isPublished(p) && stockOf(p) > 0);
    },
    [id, isOwner],
    !isOwner,
  );
  const ordersState = useAsync(() => orderService.listForArtisan(), [id], canManage && isOwner);

  const orders = (ordersState.data ?? []).filter((o) =>
    o.items.some((i) => itemBelongsTo(i, id)),
  );

  return {
    isLoading: !isHydrated || artisanState.loading || (!isOwner && productsState.loading) || (canManage && isOwner && ordersState.loading),
    artisan: artisanState.data,
    products: productsState.data ?? [],
    orders,
    canManage,
    isOwner,
  };
}