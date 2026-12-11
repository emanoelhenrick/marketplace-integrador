"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useNotifications } from "@/hooks/use-notifications";
import { useSession } from "@/hooks/use-session";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Sino de notificações para compradores e artesãos (admin não recebe). */
export function NotificationBell() {
  const { enabled, feed, refresh, markRead, markAllRead } = useNotifications();
  const { isArtisan } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  if (!enabled) return null;

  const orderHref = (orderId: string | null) =>
    !orderId ? "/orders" : isArtisan ? "/orders" : `/orders/${orderId}`;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Notificações${feed.unreadCount ? `, ${feed.unreadCount} não lida(s)` : ""}`}
        aria-expanded={isOpen}
        onClick={() => {
          setIsOpen((open) => !open);
          if (!isOpen) void refresh();
        }}
        className="relative p-2 rounded-full hover:bg-muted transition-colors cursor-pointer"
      >
        <Bell className="w-6 h-6" />
        {feed.unreadCount > 0 && (
          <Badge className="absolute -top-1 -right-1 px-1.5 py-0 text-[10px] h-4 min-w-4 flex items-center justify-center">
            {feed.unreadCount > 9 ? "9+" : feed.unreadCount}
          </Badge>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-md border bg-background shadow-lg z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b">
            <span className="font-semibold">Notificações</span>
            {feed.unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllRead()}
                className="text-xs text-brand-strong hover:underline cursor-pointer"
              >
                Marcar todas como lidas
              </button>
            )}
          </div>

          {feed.items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground text-center">
              Nenhuma notificação por enquanto.
            </p>
          ) : (
            <ul className="max-h-96 overflow-y-auto divide-y">
              {feed.items.map((notification) => (
                <li key={notification.id}>
                  <Link
                    href={orderHref(notification.orderId)}
                    onClick={() => {
                      setIsOpen(false);
                      if (!notification.read) void markRead(notification.id);
                    }}
                    className={cn(
                      "block px-4 py-3 hover:bg-muted transition-colors",
                      !notification.read && "bg-brand-soft/40",
                    )}
                  >
                    <p className="text-sm font-medium flex items-center gap-2">
                      {!notification.read && (
                        <span className="inline-block w-2 h-2 rounded-full bg-brand-strong" aria-hidden />
                      )}
                      {notification.title}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{notification.message}</p>
                    <p className="text-[11px] text-muted-foreground mt-1">
                      {formatDateTime(notification.createdAt)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
