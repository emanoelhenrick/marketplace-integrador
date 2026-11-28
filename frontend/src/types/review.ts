import type { Id } from "./common";

export interface Review {
  id: Id;
  productId: Id;
  authorName: string;
  authorId?: Id;
  rating: number;
  comment: string;
  createdAt: string;
  mine?: boolean;
}

export interface ReviewInput {
  rating: number;
  comment: string;
}
