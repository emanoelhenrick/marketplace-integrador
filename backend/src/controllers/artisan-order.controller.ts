import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { ArtisanOrderService } from "../services/artisan-order.service";
import { orderIdParamsSchema, updateArtisanOrderStatusSchema } from "../validators/artisan-order.validator";

export class ArtisanOrderController {
  constructor(
    private readonly artisanOrderService = new ArtisanOrderService()
  ) {}

  list = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.artisanOrderService.list(req.user!);
    return res.status(200).json(result);
  };

  getById = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = orderIdParamsSchema.parse(req.params);
    const result = await this.artisanOrderService.getById(
      req.user!,
      id
    );
    return res.status(200).json(result);
  };

  updateStatus = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = orderIdParamsSchema.parse(req.params);
    const status = updateArtisanOrderStatusSchema.parse(req.body);
    const result = await this.artisanOrderService.updateStatus(
      req.user!,
      id,
      status
    );
    return res.status(200).json(result);
  };
}
