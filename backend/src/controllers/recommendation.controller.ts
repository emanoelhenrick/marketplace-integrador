import { Request, Response } from "express";
import { RecommendationService } from "../services/recommendation.service";
import { recommendationQuerySchema } from "../validators/recommendation.validator";

export class RecommendationController {
  constructor(
    private readonly recommendationService = new RecommendationService()
  ) {}

  list = async (req: Request, res: Response) => {
    const { limit } = recommendationQuerySchema.parse(req.query);
    const recommendations =
      await this.recommendationService.getRecommendations(limit);

    return res.status(200).json(recommendations);
  };
}
