export interface CreateProductDto {
  name?: string | null;
  category?: string | null;
  technique?: string | null;
  price?: number | string | null;
  location?: string | null;
  region?: string | null;
  description?: string | null;
  story?: string | null;
  image?: string | null;
  quantity?: number | string | null;
}

export interface UpdateProductDto {
  name?: string | null;
  category?: string | null;
  technique?: string | null;
  price?: number | string | null;
  location?: string | null;
  region?: string | null;
  description?: string | null;
  story?: string | null;
  image?: string | null;
  quantity?: number | string | null;
}

export interface StockUpdateDto {
  quantity?: number | string | null;
  stock?: number | string | null;
}

export interface StatusUpdateDto {
  active?: boolean;
}

export interface ProductFiltersDto {
  category?: string;
  location?: string;
  technique?: string;
  region?: string;
  q?: string;
}