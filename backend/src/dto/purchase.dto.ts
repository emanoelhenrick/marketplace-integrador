export interface PurchaseItemDto {
  productId?: number | string;
  quantity?: number | string;
}

export interface FinalizePurchaseDto {
  items?: PurchaseItemDto[];
  shippingAddress?: Record<string, unknown>;
  paymentMethod?: "pix" | "credit_card" | "boleto";
}
