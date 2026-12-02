import { Request, Response } from "express";
import { BusinessError } from "../errors/business-error";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { ArtisanProfileService } from "../services/artisan-profile.service";
import { UserService } from "../services/user.service";
import {
  idParamsSchema,
  paginationQuerySchema,
} from "../validators/artisan.validator";
import {
  updateArtisanProfileRequestSchema,
  updateUserStatusSchema,
} from "../validators/user.validator";

export class UserController {
  constructor(
    private readonly artisanProfileService = new ArtisanProfileService(),
    private readonly userService = new UserService()
  ) {}

  list = async (_req: AuthenticatedRequest, res: Response) => {
    const users = await this.userService.list();
    return res.json(users);
  };

  updateStatus = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = idParamsSchema.parse(req.params);
    const { active } = updateUserStatusSchema.parse(req.body);

    if (id === req.user!.id) {
      throw new BusinessError("Um administrador não pode desativar sua própria conta.");
    }

    const updated = await this.userService.updateActive(id, active);

    return res.json({
      message: active
        ? "Conta ativada com sucesso."
        : "Conta desativada com sucesso.",
      user: updated,
    });
  };

  getPublicProfile = async (req: Request, res: Response) => {
    const { id } = idParamsSchema.parse(req.params);
    const { page, limit } = paginationQuerySchema.parse(req.query);
    const result = await this.artisanProfileService.getPublicProfile(
      id,
      page,
      limit
    );
    return res.json(result);
  };

  updateProfile = async (req: AuthenticatedRequest, res: Response) => {
    const { profile } = updateArtisanProfileRequestSchema.parse({
      profile: req.body,
      hasAvatarFile: Boolean(req.file),
    });
    const result = await this.artisanProfileService.updateProfile(
      req.user!,
      profile,
      req.file
    );
    return res.json(result);
  };
}
