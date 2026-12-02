import { z } from "zod";
import { idParamsSchema } from "./artisan.validator";

export const updateUserStatusSchema = z.object({
  active: z.boolean({
    required_error: "O campo active deve ser verdadeiro ou falso.",
    invalid_type_error: "O campo active deve ser verdadeiro ou falso.",
  }),
});

const optionalText = z.string().optional();
const optionalList = z.union([z.string(), z.array(z.string())]).optional();

export const updateArtisanProfileSchema = z.object({
  avatarUrl: z.string().trim().refine(
    (value) =>
      !value ||
      /^https?:\/\//i.test(value) ||
      /^data:image\/(?:png|jpeg);base64,/i.test(value),
    "Informe uma URL HTTP(S) válida ou envie uma imagem PNG/JPEG."
  ).optional(),
  bio: optionalText,
  culturalHistory: optionalText,
  quote: optionalText.refine(
    (value) => value === undefined || value.trim().split(/\s+/).filter(Boolean).length <= 300,
    "A biografia deve ter no máximo 300 palavras."
  ),
  craft: optionalText,
  craftYears: optionalText,
  location: optionalText.refine(
    (value) => value === undefined || value.trim().length <= 150,
    "A localidade deve ter no máximo 150 caracteres."
  ),
  polo: optionalText,
  region: optionalText,
  techniques: optionalList,
  materials: optionalList,
  culturalSeal: z.union([z.boolean(), z.string()])
    .transform((value) =>
      typeof value === "string" ? value.trim().toLowerCase() : value
    )
    .pipe(z.union([z.boolean(), z.enum(["true", "false"])]))
    .transform((value) => value === true || value === "true")
    .optional(),
});

export const updateArtisanProfileRequestSchema = z.object({
  profile: updateArtisanProfileSchema,
  hasAvatarFile: z.boolean(),
}).refine(
  ({ profile, hasAvatarFile }) =>
    hasAvatarFile || Object.keys(profile).length > 0,
  "Informe ao menos um campo para atualizar o perfil."
);

export const userIdParamsSchema = idParamsSchema;
