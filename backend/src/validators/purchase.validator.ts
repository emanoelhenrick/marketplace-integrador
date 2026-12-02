import { z } from "zod";
import { positiveIntegerInputSchema } from "./common.validator";

const purchaseItemSchema = z.object({
  productId: positiveIntegerInputSchema(
    "Produto e quantidade devem ser números inteiros positivos."
  ),
  quantity: positiveIntegerInputSchema(
    "Produto e quantidade devem ser números inteiros positivos."
  ),
});

export const finalizePurchaseSchema = z.object({
  items: z.array(purchaseItemSchema).optional(),
  shippingAddress: z.record(z.unknown()).optional(),
  paymentMethod: z.enum(["pix", "credit_card", "boleto"]).optional(),
});

export const idempotencyKeySchema = z.string().trim().min(1).max(255).optional();
