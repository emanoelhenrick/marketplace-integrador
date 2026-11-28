import { api } from "./api";
import { ENDPOINTS } from "./endpoints";
import type { Id } from "@/types/common";
import type { Review, ReviewInput } from "@/types/review";

interface ApiReview {
  id: Id;
  productId?: Id;
  rating: number;
  comment: string;
  createdAt: string;
  user?: { id: Id; name: string } | null;
}

interface ApiReviewList {
  averageRating: number;
  totalReviews: number;
  reviews: ApiReview[];
}

interface ApiCreatedReview {
  review: ApiReview;
  averageRating: number;
}

const firstName = (name?: string): string => name?.trim().split(/\s+/)[0] || "Cliente";

function toReview(review: ApiReview, productId: Id): Review {
  return {
    id: review.id,
    productId: review.productId ?? productId,
    authorName: firstName(review.user?.name),
    authorId: review.user?.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

export const reviewService = {
  async listByProduct(productId: Id): Promise<Review[]> {
    const { data } = await api.get<ApiReviewList>(ENDPOINTS.reviews.byProduct(productId));
    const list = Array.isArray(data?.reviews) ? data.reviews : [];
    return list.map((review) => toReview(review, productId));
  },

  async create(productId: Id, input: ReviewInput): Promise<Review> {
    const { data } = await api.post<ApiCreatedReview>(ENDPOINTS.reviews.create, { productId, ...input });
    return toReview(data.review, productId);
  },
};