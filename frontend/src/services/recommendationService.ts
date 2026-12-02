import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { RecommendationResponse } from "@/types/recommendation";

export const recommendationService = {
  async get(limit = 8): Promise<RecommendationResponse> {
    const { data } = await api.get<RecommendationResponse>(
      ENDPOINTS.recommendations,
      {
        params: { limit },
      }
    );

    return data;
  },
};