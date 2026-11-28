import { create } from "zustand";
import { setAuthToken, setUnauthorizedHandler } from "@/services/api";
import { clearStoredToken, storeToken } from "@/lib/token-storage";
import { toast } from "@/store/toast";
import type { User } from "@/types/user";

interface AuthStore {
  user: User | null;
  /**
   * `false` até o AuthHydrator terminar de ler/validar o token salvo. Enquanto isso
   * não dá para afirmar que o visitante está deslogado, então telas protegidas
   * esperam em vez de piscar "faça login".
   */
  hydrated: boolean;
  /** Login/cadastro concluído: guarda o token no localStorage e libera as requisições. */
  login: (user: User, token: string) => void;
  /** Sessão recuperada de um token que já estava salvo (não regrava o storage). */
  restore: (user: User) => void;
  /** Encerra a sessão: apaga o token da memória e do localStorage. */
  logout: () => void;
}

export const useAuthStore = create<AuthStore>()((set) => ({
  user: null,
  hydrated: false,

  login: (user, token) => {
    setAuthToken(token);
    storeToken(token);
    set({ user, hydrated: true });
  },

  restore: (user) => set({ user, hydrated: true }),

  logout: () => {
    setAuthToken(null);
    clearStoredToken();
    set({ user: null, hydrated: true });
  },
}));

// Token inválido/expirado em qualquer requisição: encerra a sessão e avisa a pessoa.
setUnauthorizedHandler(() => {
  useAuthStore.getState().logout();
  toast.info("Sua sessão expirou", { description: "Entre novamente para continuar." });
});
