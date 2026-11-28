"use client";

import { useState } from "react";
import { buildUser } from "@/lib/session-user";
import { setAuthToken } from "@/services/api";
import { parseApiError } from "@/services/errors";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import type { LoginCredentials, User } from "@/types/user";

export function useLogin() {
  const storeLogin = useAuthStore((state) => state.login);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const login = async (credentials: LoginCredentials): Promise<User | null> => {
    setError(null);
    setIsLoading(true);
    try {
      const { token } = await authService.login(credentials);
      if (!token) throw new Error("Resposta de login sem token.");

      // O /auth/me e o perfil público precisam do token já configurado nas requisições.
      setAuthToken(token);
      let user: User;
      try {
        user = await authService.loadSession(token, credentials.email);
      } catch (err) {
        const { status } = parseApiError(err);
        if (status === 401 || status === 403) throw err;
        // Falha momentânea só no /auth/me: o login em si deu certo, segue com os dados do token.
        user = buildUser(token, {}, credentials.email);
      }

      if (user.active === false) {
        setAuthToken(null);
        setError("Esta conta está desativada. Entre em contato com a administração.");
        return null;
      }

      storeLogin(user, token);
      return user;
    } catch (err) {
      setAuthToken(null);
      setError(parseApiError(err, undefined, { 401: "E-mail ou senha inválidos." }).message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { login, error, isLoading };
}
