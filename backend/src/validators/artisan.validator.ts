import { z } from "zod";

const queryText = (maxLength: number) =>
  z.string().trim().max(maxLength, "O filtro informado é muito longo.").optional();

export const artisanFiltersSchema = z.object({
  craft: queryText(100),
  location: queryText(150),
  region: queryText(100),
});

export const idParamsSchema = z.object({
  id: z.string().min(1, "Identificador inválido.").max(128, "Identificador inválido."),
});

export const paginationQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
}).superRefine((query, context) => {
  for (const [field, value] of Object.entries(query)) {
    if (
      value !== undefined &&
      value !== "" &&
      (!Number.isSafeInteger(Number(value)) || Number(value) < 1)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: [field],
        message: "Página e limite devem ser números inteiros positivos.",
      });
    }
  }
});
