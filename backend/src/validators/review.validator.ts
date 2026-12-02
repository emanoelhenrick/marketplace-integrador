import { z } from "zod";
import { idParamsSchema } from "./artisan.validator";
import { positiveIntegerInputSchema } from "./common.validator";

const ratingInput = z.union([z.number(), z.string()]).transform(Number).refine(
  (rating) => Number.isInteger(rating) && rating >= 1 && rating <= 5,
  "A nota deve ser um número inteiro entre 1 e 5."
);

export const reviewDetailsSchema = z.object({
  orderId: z.string().trim().min(1).optional(),
  rating: ratingInput,
  comment: z.string().trim().min(1, "O comentário é obrigatório."),
});

export const createReviewSchema = reviewDetailsSchema.extend({
  productId: positiveIntegerInputSchema("Produto não encontrado."),
});

export const reviewProductParamsSchema = z.object({
  productId: z.string().regex(/^\d+$/, "Produto não encontrado."),
}).refine(
  (params) =>
    Number.isSafeInteger(Number(params.productId)) && Number(params.productId) > 0,
  {
  path: ["productId"],
  message: "Produto não encontrado.",
  }
);

export const productIdParamsSchema = idParamsSchema.extend({
  id: z.string().regex(/^\d+$/, "Produto não encontrado."),
}).refine(
  (params) => Number.isSafeInteger(Number(params.id)) && Number(params.id) > 0,
  {
  path: ["id"],
  message: "Produto não encontrado.",
  }
);
