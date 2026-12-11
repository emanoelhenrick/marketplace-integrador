"use client";

import { useCallback, useEffect, useState } from "react";
import { notificationService } from "@/services/notificationService";
import { useSession } from "@/hooks/use-session";
import type { NotificationFeed } from "@/types/notification";

const POLL_INTERVAL_MS = 20_000;
const EMPTY_FEED: NotificationFeed = { unreadCount: 0, items: [] };

/**
 * Busca as notificações do usuário logado e atualiza a cada 20 s.
 * Elas são criadas pelo backend de forma assíncrona (fila `jobs`), por isso
 * podem chegar alguns instantes depois da ação que as originou.
 */
export function useNotifications() {
  const { isAuthenticated, isAdmin } = useSession();
  const enabled = isAuthenticated && !isAdmin;
  const [feed, setFeed] = useState<NotificationFeed>(EMPTY_FEED);

  const refresh = useCallback(() => {
    if (!enabled) return Promise.resolve();
    return notificationService
      .list()
      .then(setFeed)
      // Falha silenciosa: o sino apenas deixa de atualizar até a próxima rodada.
      .catch(() => undefined);
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const load = () =>
      notificationService
        .list()
        .then((data) => {
          if (active) setFeed(data);
        })
        .catch(() => undefined);

    load();
    const timer = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [enabled]);

  const markRead = useCallback(async (id: string) => {
    setFeed((current) => ({
      unreadCount: Math.max(
        0,
        current.unreadCount - (current.items.some((n) => n.id === id && !n.read) ? 1 : 0),
      ),
      items: current.items.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    await notificationService.markRead(id).catch(() => undefined);
  }, []);

  const markAllRead = useCallback(async () => {
    setFeed((current) => ({
      unreadCount: 0,
      items: current.items.map((n) => ({ ...n, read: true })),
    }));
    await notificationService.markAllRead().catch(() => undefined);
  }, []);

  return { enabled, feed: enabled ? feed : EMPTY_FEED, refresh, markRead, markAllRead };
}
