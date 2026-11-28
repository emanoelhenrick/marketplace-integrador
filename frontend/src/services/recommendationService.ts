import { coldStartFallback } from "@/lib/recommendations";
import { productService } from "./productService";
import type { RecommendationResponse } from "@/types/recommendation";

export const recommendationService = {
  /**
   * O Swagger não tem endpoint de recomendações: as sugestões saem da vitrine
   * (GET /products), ordenadas por avaliação e apenas com itens compráveis.
   */
  async get(limit = 8): Promise<RecommendationResponse> {
    const catalog = await productService.list();
    return coldStartFallback(catalog, limit);
  },
};
