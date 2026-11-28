import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import { buildUser } from "@/lib/session-user";
import { decodeJwtPayload } from "@/lib/jwt";
import type { AuthResponse, LoginCredentials, RegisterPayload, User } from "@/types/user";

interface PublicProfile {
  name?: string | null;
  avatarUrl?: string | null;
}

/**
 * O servidor expõe nome e foto só no perfil público do artesão; para os demais
 * perfis o nome é derivado do e-mail (ver lib/session-user). Falha aqui nunca
 * derruba o login: é um enriquecimento opcional.
 */
async function fetchPublicProfile(token: string): Promise<Partial<User>> {
  try {
    const { id, role } = decodeJwtPayload<Partial<User>>(token);
    if (role !== "artisan" || !id) return {};

    const { data } = await api.get<PublicProfile>(ENDPOINTS.artisans.byId(id));
    return {
      ...(data.name ? { name: data.name } : {}),
      ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
    };
  } catch {
    return {};
  }
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>(ENDPOINTS.auth.login, credentials);
    return data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>(ENDPOINTS.auth.register, payload);
    return data;
  },

  async me(): Promise<Partial<User>> {
    const { data } = await api.get<{ user: Partial<User> }>(ENDPOINTS.auth.me);
    return data.user;
  },

  /**
   * Valida o token no servidor (/auth/me) e monta o usuário da sessão.
   * Pré-requisito: o token já foi entregue ao `setAuthToken`. Lança se o /auth/me
   * falhar (o chamador decide o que fazer com 401/403 e com queda de rede).
   */
  async loadSession(token: string, fallbackEmail = ""): Promise<User> {
    const [me, profile] = await Promise.all([authService.me(), fetchPublicProfile(token)]);
    return buildUser(token, { ...profile, ...me }, fallbackEmail);
  },
};
