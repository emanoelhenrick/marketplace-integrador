import { Router } from "express";
import { RecommendationController } from "../controllers/recommendation.controller";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const recommendationController = new RecommendationController();

router.get("/", asyncHandler(recommendationController.list));

export default router;
