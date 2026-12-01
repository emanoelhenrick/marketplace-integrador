import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { Artisan, ArtisanProfileInput } from "@/types/artisan";
import type { Id } from "@/types/common";
import type { Product } from "@/types/product";

export const artisansService = {
  async list(): Promise<Artisan[]> {
    const { data } = await api.get<Artisan[]>(ENDPOINTS.artisans.list);
    return data;
  },

  async getById(id: Id): Promise<Artisan> {
    const { data } = await api.get<Artisan>(ENDPOINTS.artisans.byId(id));
    return data;
  },

  /** Perfil público (GET /users/{id}/profile). */
  async getPublicProfile(id: Id): Promise<Artisan> {
    const { data } = await api.get<Artisan | { artisan: Artisan }>(ENDPOINTS.users.publicProfile(id));
    return "artisan" in data ? data.artisan : data;
  },

  /** PATCH /users/me/profile: sem id na rota, só dá para editar o próprio perfil. */
  async updateMyProfile(input: ArtisanProfileInput): Promise<Artisan> {
    const { data } = await api.patch<Artisan>(ENDPOINTS.users.myProfile, input);
    return data;
  },

  async listProducts(id: Id): Promise<Product[]> {
  type ApiProduct = Product & { quantity?: number };

  const { data } = await api.get<ApiProduct[] | { products?: ApiProduct[] }>(
    ENDPOINTS.artisans.products(id),
  );

  const list = Array.isArray(data) ? data : (data?.products ?? []);

  return list.map((p) => ({
    ...p,
    stock: Number(p.stock ?? p.quantity ?? 0),
    artisanId: p.artisanId ?? id,
  }));
},
};
