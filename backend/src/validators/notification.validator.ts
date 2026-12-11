import { z } from "zod";

export const notificationIdParamsSchema = z.object({
  id: z.string().uuid("Identificador de notificação inválido."),
});
