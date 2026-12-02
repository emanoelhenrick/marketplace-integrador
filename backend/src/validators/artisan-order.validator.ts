import { z } from "zod";
import { idParamsSchema } from "./artisan.validator";

export const updateArtisanOrderStatusSchema = z.object({
  status: z.enum(["pending", "processing", "shipped"], {
    required_error: "Status inválido. Use pending, processing ou shipped.",
    invalid_type_error: "Status inválido. Use pending, processing ou shipped.",
  }),
});

export const orderIdParamsSchema = idParamsSchema;
