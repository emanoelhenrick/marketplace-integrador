import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { OrderService } from "../services/order.service";
import { idParamsSchema } from "../validators/artisan.validator";

export class OrderController {
  constructor(private readonly orderService = new OrderService()) {}

  list = async (req: AuthenticatedRequest, res: Response) => {
    const result = await this.orderService.listByBuyer(req.user!);
    return res.status(200).json(result);
  };

  getById = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = idParamsSchema.parse(req.params);
    const result = await this.orderService.getByIdForBuyer(
      req.user!,
      id
    );
    return res.status(200).json(result);
  };
}
