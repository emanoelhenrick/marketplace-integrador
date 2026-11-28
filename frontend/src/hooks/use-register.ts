"use client";

import { useState } from "react";
import { buildUser } from "@/lib/session-user";
import { parseApiError } from "@/services/errors";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/store/authStore";
import type { RegisterPayload, User } from "@/types/user";

export function useRegister() {
  const storeLogin = useAuthStore((state) => state.login);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const register = async (data: RegisterPayload): Promise<User | null> => {
    setError(null);
    setIsLoading(true);
    try {
      const { token } = await authService.register(data);

      if (!token) {
        setError("Conta criada, mas não foi possível iniciar a sessão. Entre com seu e-mail e senha.");
        return null;
      }

      // O cadastro já devolve o token (login automático). O nome digitado vale para esta
      // sessão; depois de um refresh o nome vem do servidor (ver lib/session-user).
      const user = buildUser(
        token,
        { name: data.name, email: data.email, phone: data.phone, active: true },
        data.email,
      );
      storeLogin(user, token);
      return user;
    } catch (err) {
      setError(parseApiError(err).message);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { register, error, isLoading };
}
