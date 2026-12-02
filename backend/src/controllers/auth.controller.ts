import { Request, Response } from "express";
import { BusinessError, UnauthorizedError } from "../errors/business-error";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AuthService } from "../services/auth.service";
import { loginSchema, registerSchema } from "../validators/auth.validator";

export class AuthController {
  constructor(private readonly authService = new AuthService()) {}

  register = async (req: Request, res: Response) => {
    const input = registerSchema.parse(req.body);
    const {
      name, email, password, role, avatarUrl, phone, cpf, address,
      craft, craftYears, quote, location, polo, region, totalWorks,
    } = input;

    const publicRole = role === "artisan" ? "artisan" : "client";

    try {
      const result = await this.authService.register({
        name,
        email,
        password,
        role: publicRole,
        avatarUrl,
        phone,
        cpf,
        address,
        craft,
        craftYears,
        quote,
        location,
        polo,
        region,
        totalWorks,
      });

      return res.status(201).json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro ao registrar usuário.";
      throw new BusinessError(message);
    }
  };

  login = async (req: Request, res: Response) => {
    const { email, password } = loginSchema.parse(req.body);

    try {
      const result = await this.authService.login({ email, password });
      return res.json(result);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro ao autenticar usuário.";
      throw new UnauthorizedError(message);
    }
  };

  me = async (req: AuthenticatedRequest, res: Response) => {
    const user = await this.authService.getCurrentUser(req.user!.id);
    if (!user) {
      throw new UnauthorizedError("Usuário autenticado não encontrado.");
    }

    return res.json({ user });
  };
}
