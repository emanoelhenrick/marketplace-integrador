import { Router } from "express";
import { ReviewController } from "../controllers/review.controller";
import {
  authMiddleware,
  AuthenticatedRequest,
  requireRole,
} from "../middleware/auth.middleware";
import { asyncHandler } from "../middleware/error.middleware";

const router = Router();
const reviewController = new ReviewController();

router.post(
  "/",
  authMiddleware,
  requireRole("client"),
  asyncHandler<AuthenticatedRequest>(reviewController.create)
);
router.get(
  "/product/:productId",
  asyncHandler(reviewController.listByProduct)
);

export default router;
