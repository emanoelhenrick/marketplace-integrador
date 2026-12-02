import { z } from "zod";

const optionalText = z.string().nullable().optional();

export const registerSchema = z.object({
  name: z.string({
    required_error: "Nome, email e senha são obrigatórios.",
    invalid_type_error: "Nome deve ser um texto.",
  }).min(1, "Nome, email e senha são obrigatórios."),
  email: z.string({
    required_error: "Nome, email e senha são obrigatórios.",
    invalid_type_error: "Email deve ser um texto.",
  }).trim().email("Email inválido."),
  password: z.string({
    required_error: "Nome, email e senha são obrigatórios.",
    invalid_type_error: "Senha deve ser um texto.",
  }).min(1, "Nome, email e senha são obrigatórios."),
  role: z.enum(["client", "artisan"]).optional(),
  avatarUrl: optionalText,
  phone: optionalText,
  cpf: optionalText,
  address: z.record(z.unknown()).nullable().optional(),
  craft: optionalText,
  craftYears: optionalText,
  quote: optionalText,
  location: optionalText,
  polo: optionalText,
  region: optionalText,
  totalWorks: z.union([
    z.number().safe().nonnegative(),
    z.string().regex(/^\d+$/).transform(Number).pipe(z.number().safe().nonnegative()),
  ]).nullable().optional(),
});

export const loginSchema = z.object({
  email: z.string({
    required_error: "Email e senha são obrigatórios.",
    invalid_type_error: "Email deve ser um texto.",
  }).trim().email("Email inválido."),
  password: z.string({
    required_error: "Email e senha são obrigatórios.",
    invalid_type_error: "Senha deve ser um texto.",
  }).min(1, "Email e senha são obrigatórios."),
});
