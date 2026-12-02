import { Request, Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { ReviewService } from "../services/review.service";
import {
  createReviewSchema,
  reviewProductParamsSchema,
} from "../validators/review.validator";

export class ReviewController {
  constructor(private readonly reviewService = new ReviewService()) {}

  create = async (req: AuthenticatedRequest, res: Response) => {
    const dto = createReviewSchema.parse(req.body);
    const productId = Number(dto.productId);

    const result = await this.reviewService.create(req.user!, productId, dto);
    return res.status(201).json(result);
  };

  listByProduct = async (req: Request, res: Response) => {
    const { productId: rawProductId } =
      reviewProductParamsSchema.parse(req.params);
    const productId = Number(rawProductId);

    return res.json(await this.reviewService.listByProduct(productId));
  };
}
