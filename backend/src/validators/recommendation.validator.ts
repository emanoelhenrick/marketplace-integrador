import { z } from "zod";

export const recommendationQuerySchema = z.object({
  limit: z.string()
    .regex(/^-?\d+$/, "O limite deve ser um número inteiro.")
    .refine((value) => Number.isSafeInteger(Number(value)), "O limite é inválido.")
    .optional(),
}).transform(({ limit }) => {
  const requestedLimit = Number(limit ?? 8);
  return { limit: Math.min(50, Math.max(1, requestedLimit)) };
});
