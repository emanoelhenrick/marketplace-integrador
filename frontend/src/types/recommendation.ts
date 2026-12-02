import type { Product } from "./product";

export type RecommendationStrategy =
  | "personalized"
  | "cold_start"
  | "content_based_tfidf";

export interface RecommendationResponse {
  strategy: RecommendationStrategy;
  items: Product[];
  metadata?: {
    processed: number;
    workers: number;
    elapsedMs: number;
  };
}
export type TrackedEventType = "impression" | "click";

/**
 * Evento de interação. Campos fechados de propósito: nada de id, nome, e-mail
 * ou token do usuário. `sessionId` é um UUID aleatório por carregamento da página, sem vínculo
 * com a conta.
 */
export interface TrackedEvent {
  type: TrackedEventType;
  productId: string;
  surface: string;
  position?: number;
  sessionId: string;
  timestamp: string;
}
