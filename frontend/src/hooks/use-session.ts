"use client";

import { useAuthStore } from "@/store/authStore";
import { canPurchase, type Role } from "@/lib/permissions";

export function useSession() {
  const user = useAuthStore((state) => state.user);
  const isHydrated = useAuthStore((state) => state.hydrated);
  const role: Role = user?.role ?? null;

  return {
    user,
    role,
    /** false enquanto o token salvo ainda está sendo restaurado (evita tratar a pessoa como visitante). */
    isHydrated,
    isAuthenticated: !!user,
    isClient: role === "client",
    isArtisan: role === "artisan",
    isAdmin: role === "admin",
    canPurchase: canPurchase(role),
  };
}
