import type { Artisan } from "./artisan";
import type { Id, ModerationStatus } from "./common";

export interface Product {
  id: Id;
  name: string;
  description: string;
  story?: string;
  price: number;
  image: string;
  category: string;
  technique?: string;
  region?: string;
  location: string;
  stars: number;
  reviewsCount?: number;
  quantity?: number;
  stock?: number;
  active: boolean;
  moderationStatus?: ModerationStatus;
  artisan?: string;
  artisanId?: Id;
}

export interface ProductFormValues {
  name: string;
  description: string;
  story: string;
  price: string;
  quantity: string;
  image: string;
  category: string;
  technique: string;
  region: string;
  location: string;
}

export interface ProductInput {
  name: string;
  description: string;
  story: string;
  price: number;
  quantity: number;
  image: string;
  category: string;
  technique: string;
  region: string;
  location: string;
}

export interface ProductQuery {
  q?: string;
  category?: string;
  technique?: string;
  region?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
