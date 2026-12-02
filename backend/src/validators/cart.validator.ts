import { z } from "zod";
import { positiveIntegerInputSchema } from "./common.validator";

export const cartProductIdSchema = positiveIntegerInputSchema(
  "Produto não encontrado."
);
export const cartQuantitySchema = positiveIntegerInputSchema(
  "A quantidade deve ser um número inteiro maior que zero."
);

export const addCartItemSchema = z.object({
  productId: cartProductIdSchema,
  quantity: cartQuantitySchema,
});

export const updateCartItemSchema = z.object({
  quantity: cartQuantitySchema,
});

export const cartProductParamsSchema = z.object({
  productId: z.string().regex(/^\d+$/, "Produto não encontrado."),
}).refine(
  (params) =>
    Number.isSafeInteger(Number(params.productId)) && Number(params.productId) > 0,
  {
  path: ["productId"],
  message: "Produto não encontrado.",
  }
);
