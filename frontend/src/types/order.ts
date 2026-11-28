import type { Id } from "./common";

export interface OrderItem {
  productId: Id;
  artisanId?: Id;
  productName?: string;
  quantity: number;
  unitPrice: number;
  packed?: boolean;
}

export type OrderStatus = "pending" | "paid" | "processing" | "shipped" | "delivered" | "cancelled";

export interface ShippingAddress {
  recipientName: string;
  phone: string;
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export type PaymentMethod = "pix" | "credit_card" | "boleto";

export interface Order {
  id: Id;
  userId: Id;
  customerName: string;
  customerEmail: string;
  status: OrderStatus;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
  shippingAddress?: ShippingAddress;
  paymentMethod?: PaymentMethod;
}

export type ShippingAddressInput = Pick<ShippingAddress, "zipCode" | "street" | "number"> &
  Partial<Omit<ShippingAddress, "zipCode" | "street" | "number">>;

export interface CreateOrderPayload {
  items: { productId: Id; quantity: number }[];
  shippingAddress: ShippingAddressInput;
  paymentMethod: PaymentMethod;
}