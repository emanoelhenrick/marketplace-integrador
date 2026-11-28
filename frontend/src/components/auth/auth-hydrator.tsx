"use client";

import { useEffect } from "react";
import { isJwtExpired } from "@/lib/jwt";
import { buildUser } from "@/lib/session-user";
import { AUTH_STORAGE_KEY, readStoredToken } from "@/lib/token-storage";
import { setAuthToken } from "@/services/api";
import { authService } from "@/services/authService";
import { parseApiError } from "@/services/errors";
import { useAuthStore } from "@/store/authStore";

/**
 * Restaura a sessão a partir do token salvo no localStorage (sobrevive ao refresh) e
 * a mantém sincronizada entre abas: login/logout em uma aba vale para as outras.
 *
 * Fluxo: sem token ou token vencido → visitante · token válido → confirma no /auth/me.
 * 401/403 encerra a sessão; falha de rede mantém o usuário com os dados do próprio token.
 */
export function AuthHydrator() {
  useEffect(() => {
    let unmounted = false;
    let runId = 0;

    const restore = async () => {
      const current = ++runId;
      const isStale = () => unmounted || current !== runId;
      const { restore: setUser, logout } = useAuthStore.getState();

      const token = readStoredToken();
      if (!token || isJwtExpired(token)) return logout();

      setAuthToken(token);
      try {
        const user = await authService.loadSession(token);
        if (isStale()) return;
        if (user.active === false) return logout();
        setUser(user);
      } catch (err) {
        if (isStale()) return;
        const { status } = parseApiError(err);
        if (status === 401 || status === 403) return logout();
        // Backend fora do ar: não derruba a sessão por isso, usa o que o token já informa.
        setUser(buildUser(token));
      }
    };

    // Outra aba fez login/logout (ou limpou o storage): reaplica o que está salvo.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== AUTH_STORAGE_KEY) return;
      void restore();
    };

    void restore();
    window.addEventListener("storage", onStorage);

    return () => {
      unmounted = true;
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
