"use client";

import { useState } from "react";
import { parseApiError } from "@/services/errors";
import { toast } from "@/store/toast";
import { adminService } from "@/services/adminService";
import { useAsync } from "@/hooks/use-async";
import { useSession } from "@/hooks/use-session";
import type { AdminUser } from "@/types/admin";

export function useAdminUsers() {
  const { user: me } = useSession();
  const { data, loading, error, mutate, reload } = useAsync(
    () => adminService.listUsers(),
    [],
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const canToggle = (target: AdminUser) => String(target.id) !== String(me?.id);

  const toggleActive = async (target: AdminUser) => {
    if (!canToggle(target)) {
      toast.error("Você não pode desativar a própria conta");
      return;
    }

    const nextActive = !(target.active ?? true);
    setBusyId(String(target.id));

    try {
      const updated = await adminService.setUserActive(target.id, nextActive);
      const resolvedActive =
        typeof updated?.active === "boolean" ? updated.active : nextActive;

      mutate((list) =>
        (list ?? []).map((u) =>
          String(u.id) === String(target.id)
            ? { ...u, ...(updated ?? {}), active: resolvedActive }
            : u,
        ),
      );

      toast.success(resolvedActive ? "Conta reativada" : "Conta desativada", {
        description: resolvedActive
          ? undefined
          : "O histórico do usuário foi preservado.",
      });
    } catch (err) {
      toast.error("Não foi possível alterar a conta", {
        description: parseApiError(err).message,
      });
    } finally {
      setBusyId(null);
    }
  };

  return {
    users: data ?? [],
    isLoading: loading,
    error,
    reload,
    busyId,
    canToggle,
    toggleActive,
  };
}
